# SGS DATP

MVP administrativo para gerenciamento demonstrativo de salas, horários e remanejamentos de aulas.

## Executar

```bash
npm install
npm run dev
```

Para validar a versão de produção e as regras de lint:

```bash
npm run build
npm run lint
```

## Funcionalidades

- **Visão geral:** indicadores calculados a partir dos dados atuais.
- **Salas:** pesquisa e filtros por bloco, andar e disponibilidade; cadastro, edição e exclusão.
- **Horários:** matriz diária em períodos de 50 minutos, com filtros por turno, sala, recurso e acessibilidade.
- **Remanejamentos:** busca de alternativas considerando conflito de horário, capacidade, recursos, acessibilidade e andar.
- **Persistência local:** alterações são armazenadas no `localStorage` do navegador, sem backend.

O menu navega entre `#/dashboard`, `#/rooms`, `#/schedule` e `#/relocations`.

## Dados demonstrativos

Na primeira utilização, o MVP carrega 45 salas, aulas em 38 salas para o dia, e um alerta de acessibilidade referente ao elevador temporariamente indisponível. A aula de Gerência de Projetos do professor Roberto (62 anos, com mobilidade reduzida) está inicialmente na I8, no segundo andar. O fluxo de remanejamento apresenta a K4, no térreo, como alternativa compatível para a turma.

A K6 está reservada ao laboratório de robótica Carranca. As demais salas térreas do bloco K não são elegíveis para remanejamentos. Os dados fictícios estão identificados na interface como demonstrativos.
