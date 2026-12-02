int etapa = 0;
unsigned long tempoAnterior = 0;

void enviarTelemetria(String statusBomba, int nivelReservatorio) {
  Serial.print("{\"etapa\":");
  Serial.print(etapa);
  Serial.print(",\"status_bomba\":\"");
  Serial.print(statusBomba);
  Serial.print("\",\"nivel_reservatorio\":");
  Serial.print(nivelReservatorio);
  Serial.println("}");
}

void setup() {
  Serial.begin(9600);
  for (int p = 0; p <= 4; p++) {
    pinMode(p, OUTPUT);
    digitalWrite(p, LOW);
  }
  pinMode(12, INPUT);
  pinMode(13, INPUT);
  Serial.println("{\"mensagem\":\"Sistema AgroIoT Inicializado\"}");
}

void loop() {
  if (digitalRead(13) == HIGH) {
    for (int p = 0; p <= 4; p++) digitalWrite(p, LOW);
    if (etapa != 0) {
      etapa = 0;
      enviarTelemetria("EMERGENCIA_PARADO", 0);
    }
  } else {
    if (etapa == 0 && digitalRead(12) == HIGH) {
      etapa = 1;
      tempoAnterior = millis();
      digitalWrite(4, HIGH);
      enviarTelemetria("ENCHENDO", 10);
    }
    if (etapa == 1 && millis() - tempoAnterior >= 1000) {
      digitalWrite(4, LOW);
      digitalWrite(0, HIGH);
      digitalWrite(3, HIGH);
      tempoAnterior = millis();
      etapa = 2;
      enviarTelemetria("NIVEL_1_ATINGIDO", 33);
    }
    if (etapa == 2 && millis() - tempoAnterior >= 3000) {
      digitalWrite(2, HIGH);
      tempoAnterior = millis();
      etapa = 3;
      enviarTelemetria("NIVEL_2_ATINGIDO", 66);
    }
    if (etapa == 3 && millis() - tempoAnterior >= 3000) {
      digitalWrite(1, HIGH);
      tempoAnterior = millis();
      etapa = 4;
      enviarTelemetria("RESERVATORIO_CHEIO", 100);
    }
    if (etapa == 4 && millis() - tempoAnterior >= 1000) {
      digitalWrite(0, LOW);
      tempoAnterior = millis();
      etapa = 5;
      enviarTelemetria("IRRIGANDO_NIVEL_ALTO", 100);
    }
    if (etapa == 5 && millis() - tempoAnterior >= 3000) {
      digitalWrite(1, LOW);
      tempoAnterior = millis();
      etapa = 6;
      enviarTelemetria("IRRIGANDO_NIVEL_MEDIO", 66);
    }
    if (etapa == 6 && millis() - tempoAnterior >= 3000) {
      digitalWrite(2, LOW);
      tempoAnterior = millis();
      etapa = 7;
      enviarTelemetria("IRRIGANDO_NIVEL_BAIXO", 33);
    }
    if (etapa == 7 && millis() - tempoAnterior >= 3000) {
      digitalWrite(3, LOW);
      tempoAnterior = millis();
      etapa = 8;
      enviarTelemetria("RESERVATORIO_VAZIO", 0);
    }
    if (etapa == 8 && millis() - tempoAnterior >= 1000) {
      digitalWrite(4, HIGH);
      tempoAnterior = millis();
      etapa = 1;
      enviarTelemetria("REINICIANDO_CICLO", 10);
    }
  }
}