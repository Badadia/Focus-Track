#include <Wire.h>
#include <Adafruit_MPU6050.h>
#include <Adafruit_Sensor.h>
#include <WiFi.h>
#include <PubSubClient.h>
#include "MAX30105.h" 
#include "heartRate.h" 

// --- SENSORES ---
Adafruit_MPU6050 mpu;
MAX30105 sensorPulso;

// --- CONFIGURAÇÕES DE REDE ---
const char* ssid = "";
const char* password = "";

const char* mqtt_server = "broker.hivemq.com"; 

const char* topico_sensor = "focustrack/alunoX/postura";
const char* topico_atuador = "focustrack/alunoX/motor";

WiFiClient espClient;
PubSubClient client(espClient);

// --- PINOS ---
const int PINO_MOTOR = 15;

// --- VARIÁVEIS DE CONTROLE GERAL ---
bool sessaoAtiva = false;
bool estadoDistraido = false; 
unsigned long tempoDistraido = 0;
unsigned long ultimoTempoSensor = 0;
const unsigned long INTERVALO_SENSOR = 500;
unsigned long ultimaTentativaMQTT = 0;

// --- LIMITES DE DISTRAÇÃO ---
const float ANGULO_LIMITE = 30.0;
const int BPM_MINIMO = 120;
const unsigned long TEMPO_LIMITE_DISTRAIDO = 3000;

// --- VARIÁVEIS DO CORAÇÃO ---
long ultimoBatimento = 0;
float batimentosPorMinuto;
int mediaBPM = 0;

// ==========================================
// FUNÇÃO DE CONEXÃO WI-FI
// ==========================================
void setup_wifi() {
  delay(10);
  Serial.println();
  Serial.print("Conectando Wi-Fi: ");
  Serial.println(ssid);
  
  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, password);
  
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\n✅ WiFi conectado com sucesso!");
}

// ==========================================
// CONTROLE REMOTO
// ==========================================
void callback(char* topic, byte* payload, unsigned int length) {
  String mensagem = "";
  for (int i = 0; i < length; i++) mensagem += (char)payload[i];
  
  if (String(topic) == topico_atuador && mensagem == "LIGAR_SESSAO") {
    sessaoAtiva = true; 
    tempoDistraido = 0; 
    estadoDistraido = false;
    Serial.println("\n▶ SESSAO INICIADA PELO SITE (REACT)");
    digitalWrite(PINO_MOTOR, HIGH); delay(200); digitalWrite(PINO_MOTOR, LOW);
  }
  
  if (String(topic) == topico_atuador && mensagem == "DESLIGAR_SESSAO") {
    sessaoAtiva = false; 
    digitalWrite(PINO_MOTOR, LOW);
    mediaBPM = 0;
    Serial.println("\n⏹ SESSAO PAUSADA PELO SITE (REACT)");
  }
}

// ===============
// SETUP
// ===============
void setup() {
  Serial.begin(115200);
  pinMode(PINO_MOTOR, OUTPUT);
  Wire.begin();

  Serial.println("\nIniciando sensores...");

  if (!mpu.begin()) {
    Serial.println("⚠️ MPU6050 nao encontrado!");
  } else {
    mpu.setAccelerometerRange(MPU6050_RANGE_8_G);
  }

  if (!sensorPulso.begin(Wire, I2C_SPEED_FAST)) {
    Serial.println("⚠️ MAX30102 nao encontrado!");
  } else {
    sensorPulso.setup(); 
    sensorPulso.setPulseAmplitudeRed(0x0A);
  }

  setup_wifi();
  client.setServer(mqtt_server, 1883);
  client.setCallback(callback); 
}

// ==========================================
// LOOP PRINCIPAL
// ==========================================
void loop() {
  if (!client.connected()) {
    unsigned long agora = millis();
    if (agora - ultimaTentativaMQTT > 5000) {
      ultimaTentativaMQTT = agora;
      String clientId = "ESP-" + String(random(0, 0xffff), HEX);
      if (client.connect(clientId.c_str())) {
         Serial.println("🌐 MQTT Conectado!");
         client.subscribe(topico_atuador);
      }
    }
  } else {
    client.loop(); 
  }

  if (!sessaoAtiva) return;

  long valorIR = sensorPulso.getIR(); 
  if (valorIR > 50000) { 
    if (checkForBeat(valorIR) == true) { 
      long delta = millis() - ultimoBatimento;
      ultimoBatimento = millis();
      batimentosPorMinuto = 60 / (delta / 1000.0);
      
      if (batimentosPorMinuto < 255 && batimentosPorMinuto > 20) {
        if (mediaBPM == 0) mediaBPM = batimentosPorMinuto;
        else mediaBPM = (mediaBPM + batimentosPorMinuto) / 2; 
      }
    }
  } else {
    mediaBPM = 0; 
  }

  if (millis() - ultimoTempoSensor >= INTERVALO_SENSOR) {
    ultimoTempoSensor = millis();

    sensors_event_t a, g, temp;
    mpu.getEvent(&a, &g, &temp);
    float anguloInclinacao = abs(atan2(a.acceleration.y, a.acceleration.z) * 180.0 / PI);

    bool alunoDistraido = (anguloInclinacao > ANGULO_LIMITE);
    if (mediaBPM > 0 && mediaBPM < BPM_MINIMO) {
        alunoDistraido = true;
    }

    if (alunoDistraido) {
      if (tempoDistraido == 0 && !estadoDistraido) {
        tempoDistraido = millis();
      } 
      else if (millis() - tempoDistraido > TEMPO_LIMITE_DISTRAIDO && !estadoDistraido) {
        Serial.println("🚨 Distração! Ligando LED e avisando o BD...");
        digitalWrite(PINO_MOTOR, HIGH);
        if(client.connected()) client.publish(topico_sensor, "CURVADO");
        estadoDistraido = true; 
      }
    } else {
      tempoDistraido = 0;
      if (estadoDistraido) {
        Serial.println("✅ Foco normalizado! Desligando LED...");
        digitalWrite(PINO_MOTOR, LOW);
        if(client.connected()) client.publish(topico_sensor, "NORMAL");
        estadoDistraido = false; 
      }
    }
  }
}