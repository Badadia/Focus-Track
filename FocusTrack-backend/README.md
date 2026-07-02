# FocusTrack - Módulo Embarcado (ESP32)

Este repositório contém o código-fonte referente ao dispositivo IoT do projeto interdisciplinar **FocusTrack**, desenvolvido para monitorar postura corporal em sessões de estudo.

## 🎯 Objetivo da Entrega
Acompanhamento da estruturação do código-fonte em C++, demonstrando a implementação de loops de controle, tratamento de interrupções de hardware e integração com a nuvem (Software/IoT).

🔗 **Link para o Protótipo Virtual (Wokwi):** (https://wokwi.com/projects/464757877161369601)

---

## 🛠️ Destaques da Arquitetura do Código

### 1. Tratamento de Interrupções
Para garantir que a inicialização ou pausa da sessão de estudo seja registrada instantaneamente, independente do que o processador estiver fazendo, substituímos o *polling* tradicional por uma interrupção de hardware:
- Utilizamos a função `attachInterrupt()` mapeada para o botão físico no pino 14 (configurado com `FALLING`).
- A rotina de serviço de interrupção (ISR) foi declarada com o atributo `IRAM_ATTR`, movendo a execução para a RAM do ESP32.
- O debouncing (filtro anti-repique mecânico de 250ms) também foi integrado à lógica da ISR.

### 2. Loops de Controle Não-Bloqueantes
A arquitetura do loop principal (`void loop()`) foi desenvolvida sob o paradigma não-bloqueante:
- **Ausência de `delay()`:** Todo o controle de tempo (leitura de sensor a cada 500ms e janela de 3 segundos de postura incorreta) é feito através da matemática da função `millis()`.
- **Reconexão Assíncrona:** A tentativa de reconexão ao Broker MQTT não trava o microcontrolador. Se a conexão cair, o sistema tenta reconectar a cada 10 segundos, mas continua lendo o sensor e controlando os atuadores locais.

### 3. Integração Inicial de Software (MQTT)
O código já integra a ponte entre o Hardware e o Software Web:
- Biblioteca `PubSubClient` configurada para conectar o ESP32 à rede Wi-Fi e a um Broker MQTT (`broker.hivemq.com`).
- Ao detectar um desvio de postura prolongado ou a recuperação da postura, o dispositivo publica *payloads* ("CURVADO" / "NORMAL") no tópico correspondente. O servidor Node.js/Web escuta este tópico para alimentar o banco de dados da aplicação.

---

## ⚙️ Dependências (Libraries)
Para compilar este código na Arduino IDE ou PlatformIO, certifique-se de instalar:
- `Adafruit MPU6050`
- `Adafruit Unified Sensor`
- `PubSubClient`
- Bibliotecas nativas do ESP32 (`WiFi.h`, `Wire.h`)
