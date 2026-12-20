# Plataforma de Colaboração Musical Assíncrona

Implementação da 5.ª iteração do projecto de Engenharia de Software (ISEL, MEIM, 2026/2027).
Casos de utilização implementados: UC04 Submeter Contribuição, UC03 Avaliar Contribuição,
UC07 Notificar Colaborador, UC08 Concluir Projecto e Seleccionar Projecto (incluído).

## Requisitos

Node.js 20 ou superior.

## Comandos

```bash
npm install                    # instala as dependências do projeto
npm install express            # instala o servidor HTTP Express
npm install -D @types/express  # instala as definições de tipos do Express para TypeScript
npm run typecheck              # compilação sem emitir ficheiros
npm test                       # testes (Jest + ts-jest)
npm run test:cobertura         # testes com cobertura de código
npm run build                  # compilação para dist/
npm start                      # compila e inicia o servidor em http://localhost:3000
```

## Organização (ver secção 8.6 do documento)

```
/plataforma-colaboracao-musical
│
├── public/                 interface web (Bootstrap 5) servida pelo Express
│	├── index.html          estrutura da interface e modais
│	├── styles.css          estilos complementares
│	└── app.js              cliente HTTP (fetch) ligado à API REST
│
├── src
│   ├── apresentacao        vistas (interfaces) e apresentadores (MVP)
│   ├── dominio
│   │   ├── entidades       entidades, enumeradores e objectos de estado
│   │   ├── servicos        interfaces e serviços de domínio, validador
│   │   └── erros           excepções de domínio
│   ├── dados               interfaces dos repositórios
│   ├── armazenamento       IArmazenamentoAudio
│   ├── transversal         DTO
│   ├── config              composição e injecção de dependências
│   └── teste               stubs, simuladores, dados de teste e testes
│
├── package.json 
├── tsconfig.json 
├── jest.config.js
└── README.md

```

Os repositórios PostgreSQL, o adaptador S3 e o canal de email não fazem parte desta iteração: o domínio depende apenas das interfaces, e tanto os testes como o servidor Express (`src/servidor.ts`) utilizam os stubs em memória de `src/teste/stubs`. 

A API REST e a interface web (`public/`) encontram-se implementadas apenas para efeitos de ligação e demonstração sobre esses stubs.

## Capturas de Ecrã

### Testes e cobertura de código

![Execução dos testes](screenshots/npm-run-test.png)
*Execução de `npm run test`*

![Execução dos testes com cobertura de código](screenshots/npm-run-test-cobertura.png)
*Execução de `npm run test:cobertura` (9 suites aprovadas, 130 testes aprovados; 99,18% de instruções, 98,33% de ramos, 96,92% de funções e 99,16% de linhas).*

### Fluxos principais (Interface Web)

<p align="center">
  <img src="screenshots/localhost_3000_ecra_A.png" alt="Description" width="500" />
  <br />
  <em>A — Ecrã geral: lista de projectos, estado e papel.</em>
</p>


![Ecrã B](screenshots/localhost_3000_ecra_B.png)
*B — Submeter Contribuição (UC04) com formulário preenchido.*

![Ecrã B sucesso](screenshots/localhost_3000_ecra_B_sucesso.png)
*B (sucesso) — Submeter Contribuição (UC04): confirmação de submissão pendente.*

![Ecrã D](screenshots/localhost_3000_ecra_D.png)
*D — Pré-escuta (ordem das faixas).*

![Ecrã E](screenshots/localhost_3000_ecra_E.png)
*E — Confirmação de conclusão (UC08).*

![Ecrã F](screenshots/localhost_3000_ecra_F.png)
*F — Projecto concluído: aviso e formulário desactivado.*

![Ecrã G](screenshots/localhost_3000_ecra_G.png)
*G — Notificações (UC07).*

### Validações e cenários de erro

![Ecrã H](screenshots/localhost_3000_ecra_H.png)
*H — Rejeição sem justificação: erro dentro do diálogo (R7).*

![Ecrã H erro](screenshots/localhost_3000_ecra_I.png)
*I (erro) — Ficheiro com formato inválido (R3).*

![Ecrã H erro](screenshots/localhost_3000_ecra_J.png)
*J (erro) — Ficheiro acima de 100 MB (R3).*

![Ecrã H erro](screenshots/localhost_3000_ecra_M.png)
*M (erro) — Submissão em projecto concluído (R4, CT04.4).*

