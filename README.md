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
