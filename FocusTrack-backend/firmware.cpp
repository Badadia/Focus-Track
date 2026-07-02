#include <Wire.h>
#include <Adafruit_MPU6050.h>
#include <Adafruit_Sensor.h>
#include <WiFi.h>
#include <PubSubClient.h>
#include "MAX30105.h" // Biblioteca do Sensor de Pulso
#include "heartRate.h" // Algoritmo que calcula o BPM

// --- SENSORES ---
Adafruit_MPU6050 mpu;
MAX30105 sensorPulso;

// --- REDE REAL (Altere para o seu Wi-Fi) ---
const char* ssid = "NOME_DO_SEU_WIFI";
const char* password = "SENHA_DO_SEU_WIFI";
const char* mqtt_server = "test.mosquitto.org"; 

const char* topico_sensor = "focustrack/alunoX/postura";
const char* topico_atuador = "focustrack/alunoX/motor";

WiFiClient espClient;
PubSubClient client(espClient);

// --- PINOS ---
const int PINO_MOTOR = 15;
const int PINO_BOTAO = 14;

// --- VARIÁVEIS DE CONTROLE ---
volatile bool flagBotaoPressionado = false; 
bool sessaoAtiva = false;
bool estadoDistraido = false; 
unsigned long tempoDistraido = 0;
unsigned long ultimoTempoSensor = 0;
const unsigned long INTERVALO_SENSOR = 500;
unsigned long ultimaTentativaMQTT = 0;

// Limites para disparar o alerta
const float ANGULO_LIMITE = 30.0;
const int BPM_MINIMO = 55; // Se cair de 55, indica sonolência!
const unsigned long TEMPO_LIMITE_DISTRAIDO = 3000;

// Variáveis do Coração
long ultimoBatimento = 0;
float batimentosPorMinuto;
int mediaBPM = 0;

// --- INTERRUPÇÃO DO BOTÃO ---
void IRAM_ATTR ISR_Botao() {
  static unsigned long ultimoTempoBotao = 0;
  unsigned long tempoAtual = millis();
  if (tempoAtual - ultimoTempoBotao > 250) {
    flagBotaoPressionado = true;
    ultimoTempoBotao = tempoAtual;
  }
}

void setup_wifi() {
  delay(10);
  Serial.print("Conectando Wi-Fi: ");
  Serial.println(ssid);
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWiFi conectado!");
}

void callback(char* topic, byte* payload, unsigned int length) {
  String mensagem = "";
  for (int i = 0; i < length; i++) mensagem += (char)payload[i];
  
  if (String(topic) == topico_atuador && mensagem == "LIGAR_SESSAO") {
    sessaoAtiva = true; tempoDistraido = 0; estadoDistraido = false;
    Serial.println("\n--- SESSAO INICIADA VIA WEB ---");
  }
  if (String(topic) == topico_atuador && mensagem == "DESLIGAR_SESSAO") {
    sessaoAtiva = false; digitalWrite(PINO_MOTOR, LOW);
    Serial.println("\n--- SESSAO PAUSADA VIA WEB ---");
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(PINO_MOTOR, OUTPUT);
  pinMode(PINO_BOTAO, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(PINO_BOTAO), ISR_Botao, FALLING); 

  // Inicia a comunicação I2C para os dois sensores
  Wire.begin();

  // 1. Inicia o Sensor de Postura
  if (!mpu.begin()) {
    Serial.println("Aviso: MPU6050 não encontrado!");
  } else {
    mpu.setAccelerometerRange(MPU6050_RANGE_8_G);
  }

  // 2. Inicia o Sensor de Pulso (MAX30102)
  if (!sensorPulso.begin(Wire, I2C_SPEED_FAST)) {
    Serial.println("Aviso: MAX30102 não encontrado!");
  } else {
    sensorPulso.setup(); 
    sensorPulso.setPulseAmplitudeRed(0x0A); // Liga o LED vermelho do sensor
  }

  setup_wifi();
  client.setServer(mqtt_server, 1883);
  client.setCallback(callback); 
}

void loop() {
  if (!client.connected()) {
    unsigned long agora = millis();
    if (agora - ultimaTentativaMQTT > 10000) {
      ultimaTentativaMQTT = agora;
      String clientId = "ESP-" + String(random(0, 0xffff), HEX);
      if (client.connect(clientId.c_str())) client.subscribe(topico_atuador); 
    }
  } else {
    client.loop(); 
  }

  if (flagBotaoPressionado) {
    flagBotaoPressionado = false;
    sessaoAtiva = !sessaoAtiva;
    digitalWrite(PINO_MOTOR, LOW);
    tempoDistraido = 0; estadoDistraido = false; 
    if(client.connected()) client.publish(topico_sensor, sessaoAtiva ? "SESSAO_INICIADA" : "SESSAO_PAUSADA");
  }

  // ==========================================
  // LEITURA DO CORAÇÃO (Roda o tempo todo rápido)
  // ==========================================
  if (sessaoAtiva) {
    long valorIR = sensorPulso.getIR(); // Lê o infravermelho (o dedo)
    
    // Se valor for maior que 50000, significa que tem um dedo encostado no sensor!
    if (valorIR > 50000) {
      if (checkForBeat(valorIR) == true) { // Se detectou uma batida
        long delta = millis() - ultimoBatimento;
        ultimoBatimento = millis();
        batimentosPorMinuto = 60 / (delta / 1000.0);
        
        // Filtra para pegar só batimentos realistas
        if (batimentosPorMinuto < 255 && batimentosPorMinuto > 20) {
          mediaBPM = (mediaBPM + batimentosPorMinuto) / 2; // Suaviza a leitura
        }
      }
    } else {
      mediaBPM = 0; // Se tirou o dedo, zera
    }
  }

  // ==========================================
  // LÓGICA PRINCIPAL (Verifica a cada 500ms)
  // ==========================================
  if (sessaoAtiva && (millis() - ultimoTempoSensor >= INTERVALO_SENSOR)) {
    ultimoTempoSensor = millis();

    // Lê a Postura
    sensors_event_t a, g, temp;
    mpu.getEvent(&a, &g, &temp);
    float anguloInclinacao = abs(atan2(a.acceleration.y, a.acceleration.z) * 180.0 / PI);

    // REGRA DE DISTRAÇÃO: Postura ruim OU Coração muito relaxado (dormindo)
    bool alunoDistraido = (anguloInclinacao > ANGULO_LIMITE);
    
    // Se ele estiver com o dedo no sensor e o BPM cair muito, também é distração (sonolência)
    if (mediaBPM > 0 && mediaBPM < BPM_MINIMO) {
        alunoDistraido = true;
        Serial.print("Sonolência detectada! BPM: "); Serial.println(mediaBPM);
    }

    if (alunoDistraido) {
      if (tempoDistraido == 0 && !estadoDistraido) {
        tempoDistraido = millis();
      } 
      else if (millis() - tempoDistraido > TEMPO_LIMITE_DISTRAIDO && !estadoDistraido) {
        Serial.println("🚨 Distração! Ligando motor LOCALMENTE...");
        digitalWrite(PINO_MOTOR, HIGH); 
        if(client.connected()) client.publish(topico_sensor, "CURVADO");
        estadoDistraido = true; 
      }
    } else {
      tempoDistraido = 0;
      if (estadoDistraido) {
        Serial.println("✅ Postura/Foco normalizados! Desligando motor...");
        digitalWrite(PINO_MOTOR, LOW); 
        if(client.connected()) client.publish(topico_sensor, "NORMAL");
        estadoDistraido = false; 
      }
    }
  }
}