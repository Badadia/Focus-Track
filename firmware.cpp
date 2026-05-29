#include <Wire.h>
#include <Adafruit_MPU6050.h>
#include <Adafruit_Sensor.h>
#include <WiFi.h>
#include <PubSubClient.h>

Adafruit_MPU6050 mpu;

const char* ssid = "Wokwi-GUEST";
const char* password = "";
const char* mqtt_server = "test.mosquitto.org"; 
const char* topico_sensor = "focustrack/alunoX/postura";

WiFiClient espClient;
PubSubClient client(espClient);

const int PINO_MOTOR = 15;
const int PINO_BOTAO = 14;

volatile bool flagBotaoPressionado = false; 

bool sessaoAtiva = false;
bool estadoDistraido = false; 
unsigned long tempoDistraido = 0;
unsigned long ultimoTempoSensor = 0;
const unsigned long INTERVALO_SENSOR = 500;
unsigned long ultimaTentativaMQTT = 0;

const float ANGULO_LIMITE = 30.0;
const unsigned long TEMPO_LIMITE_DISTRAIDO = 3000;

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

void setup() {
  Serial.begin(115200);
  pinMode(PINO_MOTOR, OUTPUT);
  
  pinMode(PINO_BOTAO, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(PINO_BOTAO), ISR_Botao, FALLING); // Aciona ao pressionar (descer sinal)

  if (!mpu.begin()) {
    Serial.println("Falha MPU6050!");
    while (1) { delay(10); }
  }

  mpu.setAccelerometerRange(MPU6050_RANGE_8_G);
  mpu.setGyroRange(MPU6050_RANGE_500_DEG);
  mpu.setFilterBandwidth(MPU6050_BAND_21_HZ);

  setup_wifi();
  client.setServer(mqtt_server, 1883);
}

void loop() {
  if (!client.connected()) {
    unsigned long agora = millis();
    if (agora - ultimaTentativaMQTT > 10000) {
      ultimaTentativaMQTT = agora;
      Serial.println("Tentando MQTT...");
      String clientId = "ESP-" + String(random(0, 0xffff), HEX);
      if (client.connect(clientId.c_str())) Serial.println("MQTT Conectado!");
    }
  } else {
    client.loop(); 
  }

  if (flagBotaoPressionado) {
    flagBotaoPressionado = false;
    sessaoAtiva = !sessaoAtiva;
    Serial.println(sessaoAtiva ? "\n--- SESSAO INICIADA ---" : "\n--- SESSAO PAUSADA ---");
    
    digitalWrite(PINO_MOTOR, LOW);
    tempoDistraido = 0;
    estadoDistraido = false; 
    
    if(client.connected()) client.publish(topico_sensor, sessaoAtiva ? "SESSAO_INICIADA" : "SESSAO_PAUSADA");
  }

  if (sessaoAtiva && (millis() - ultimoTempoSensor >= INTERVALO_SENSOR)) {
    ultimoTempoSensor = millis();

    sensors_event_t a, g, temp;
    mpu.getEvent(&a, &g, &temp);
    float anguloInclinacao = abs(atan2(a.acceleration.y, a.acceleration.z) * 180.0 / PI);

    if (anguloInclinacao > ANGULO_LIMITE) {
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
        Serial.println("✅ Postura normalizada! Desligando motor...");
        digitalWrite(PINO_MOTOR, LOW); 
        if(client.connected()) client.publish(topico_sensor, "NORMAL");
        estadoDistraido = false; 
      }
    }
  }
}