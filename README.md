# Doutor Agenda

Sistema de gestão para clínicas e consultórios. Quem administra a clínica cadastra médicos e pacientes, marca consultas respeitando a disponibilidade de cada médico e acompanha faturamento e volume de agendamentos em um dashboard. Cada conta enxerga apenas os dados da própria clínica.

Demo: https://doutor-agenda-jade.vercel.app/

## Funcionalidades

- **Conta e acesso**: cadastro e login com e-mail e senha ou com conta Google. As rotas da aplicação exigem sessão; sem ela, o usuário é levado para `/authentication`.
- **Clínica**: no primeiro acesso o usuário cria a clínica. Médicos, pacientes e agendamentos ficam vinculados a ela.
- **Médicos**: cadastro, edição e exclusão, com especialidade, preço da consulta, dias da semana e faixa de horário de atendimento.
- **Pacientes**: cadastro, edição e exclusão, com nome, e-mail, telefone e sexo.
- **Agendamentos**: criação escolhendo paciente, médico, data e horário. Os horários são oferecidos em intervalos de 30 minutos dentro da disponibilidade do médico, e os que já têm consulta aparecem como indisponíveis. O servidor confere a disponibilidade de novo antes de gravar. Também é possível excluir um agendamento.
- **Dashboard**: faturamento, total de agendamentos, pacientes e médicos, com filtro de período; gráfico diário de agendamentos e faturamento; ranking de médicos e de especialidades por número de consultas.
- **Assinatura**: plano Essential cobrado pelo Stripe Checkout. Um webhook marca o plano do usuário quando a fatura é paga e remove quando a assinatura é cancelada. Para quem já assina, o botão "Gerenciar assinatura" abre o portal do cliente do Stripe. No código atual, a assinatura não é exigida para usar as demais telas.

## Stack

| Parte | Tecnologias |
|---|---|
| Aplicação | Next.js 15 (App Router), React 19, TypeScript |
| Interface | Tailwind CSS 4, shadcn/ui, lucide-react, Recharts, TanStack Table |
| Formulários e ações | React Hook Form, Zod, Server Actions com next-safe-action, TanStack Query, nuqs |
| Banco de dados | PostgreSQL, Drizzle ORM, Drizzle Kit |
| Autenticação | better-auth (e-mail e senha, Google) |
| Pagamentos | Stripe (Checkout, webhook, portal do cliente) |
| Qualidade | ESLint, Prettier |

## Rodando localmente

Requisitos: Node.js, npm e um banco PostgreSQL.

```bash
npm install
```

Crie um arquivo `.env` na raiz com as variáveis da tabela abaixo, crie as tabelas (seção "Banco de dados") e suba a aplicação:

```bash
npm run dev
```

A aplicação abre em `http://localhost:3000` e redireciona para o login.

Outros scripts:

| Script | O que faz |
|---|---|
| `npm run build` | Gera o build de produção |
| `npm run start` | Serve o build de produção |
| `npm run lint` | Roda o ESLint |

## Variáveis de ambiente

| Variável | Descrição |
|---|---|
| `DATABASE_URL` | String de conexão do PostgreSQL, usada pela aplicação e pelo Drizzle Kit |
| `GOOGLE_CLIENT_ID` | Client ID do OAuth do Google, para o login com Google |
| `GOOGLE_CLIENT_SECRET` | Client secret do OAuth do Google |
| `NEXT_PUBLIC_APP_URL` | Endereço público da aplicação, usado nas URLs de retorno do Stripe Checkout |
| `STRIPE_SECRET_KEY` | Chave secreta do Stripe, usada para criar o checkout e validar o webhook |
| `STRIPE_ESSENTIAL_PLAN_PRICE_ID` | ID do preço do plano Essential no Stripe |
| `STRIPE_WEBHOOK_SECRET` | Segredo de assinatura do webhook do Stripe |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Chave publicável do Stripe, usada no navegador para abrir o checkout |
| `NEXT_PUBLIC_STRIPE_CUSTOMER_PORTAL_URL` | Link do portal do cliente do Stripe, aberto em "Gerenciar assinatura" |

As variáveis do Stripe só são lidas no fluxo de assinatura. O webhook fica em `/api/stripe/webhook` e trata os eventos `invoice.paid` e `customer.subscription.deleted`.

## Banco de dados

O esquema fica em `src/db/schema.ts` e o `drizzle.config.ts` aponta para ele, lendo a conexão de `DATABASE_URL`. Para criar as tabelas no banco a partir do esquema:

```bash
npx drizzle-kit push
```

A pasta `drizzle/` guarda o resultado de uma introspecção do banco (SQL comentado e esquema gerado). Ela serve de referência e não é um histórico de migrações para aplicar.

## Estrutura

```
src/
  actions/          Server Actions (médicos, pacientes, agendamentos, clínica, checkout)
  app/
    (protected)/    Telas com sidebar: dashboard, appointments, doctors, patients, subscription, clinic-form
    authentication/ Login e criação de conta
    new-subscription/ Página de oferta do plano
    api/auth/       Rotas do better-auth
    api/stripe/     Webhook do Stripe
  components/ui/    Componentes shadcn/ui
  data/             Consultas do dashboard
  db/               Conexão e esquema do Drizzle
  helpers/          Formatação de moeda e geração de horários
  hocs/             Proteção de página por sessão e clínica
  lib/              Configuração do better-auth e do next-safe-action
  middleware.ts     Redireciona visitantes sem sessão para o login
drizzle/            Introspecção do banco
drizzle.config.ts   Configuração do Drizzle Kit
```
