# AgroIoT — Sistema de Monitoramento Agroclimático e Irrigação Automatizada

Projeto desenvolvido para a disciplina **Tema Integrador IV: Internet das Coisas (IoT)** — ADS (UNIFACCAMP).

- **Aluno:** Zyon Fernando da Cruz | **RA:** S10092
- **Simulação Tinkercad:** https://www.tinkercad.com/things/cCOPhHcQnWq-agroiot

## Estrutura do Projeto
- `agroiot.ino`: Firmware do Arduino UNO R3 com máquina de estados não-bloqueante (`millis()`), controle de emergência e telemetria JSON via Serial.
- `schema.sql`: Script de criação do banco `agroiot_db` e das tabelas `leituras_telemetria` e `log_atuadores`.
- `server.js` e `package.json`: API REST em Node.js/Express integrada ao MySQL (com fallback em memória).
- `public/index.html`: Dashboard web em tempo real com Bootstrap 5 e Chart.js.

## Como Executar
1. Importe `schema.sql` no MySQL.
2. Instale as dependências e inicie o servidor:
   ```bash
   npm install
   npm start
