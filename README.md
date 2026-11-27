# KontKon: Plataforma de Inteligencia Tributaria e Auditoria RTC (LC 214/2025)

O **KontKon** e uma aplicacao SaaS multi-CNPJ para contadores e escritorios contabeis operarem a transicao da Reforma Tributaria do Consumo (2026 a 2033). O sistema unifica os tres motores tecnicos oficiais publicados pela Receita Federal do Brasil sob licenca MIT (Portaria COTEC nº 342/2026) em uma arquitetura **100% Cloudflare Serverless (Zero VPS)**.

## Pilares Funcionais

1. **Reclassificador NCM/NBS em Lote (`CST` e `cClassTrib`)**: cruza catalogos de mercadorias e servicos contra as tabelas oficiais da LC 214/2025, identifica reducoes de aliquota, sinaliza excecoes (`is_excecao`) e apura economia tributaria anual.
2. **Simulador de Regimes (Simples DAS vs. Simples Hibrido vs. Regime Regular)**: modela o Fator R, Anexos I a V, creditos de insumos e percentual de faturamento B2B para definir a estrategia fiscal mais competitiva.
3. **Auditor XML (NF-e 55, NFC-e 65, NFS-e) + DANFSe WebAssembly**: verifica aderencia a NT-008 e risco de Rejeicao SEFAZ 1091, gera o bloco `<IBSCBS>` e renderiza o PDF da DANFSe no proprio navegador via Go WebAssembly (`danfse.wasm.gz`).

## Arquitetura Zero-VPS (Cloudflare Edge)

- **Frontend**: React 19, TypeScript, Vite 6 e Tailwind CSS v4 entregues via Cloudflare Pages (`dist/`).
- **WebAssembly Client-Side**: binario Go oficial da Receita Federal (`public/wasm/danfse.wasm.gz` e `public/wasm/wasm_exec.js`) executado no navegador do usuario, sem servidores dedicados.
- **API Serverless**: Cloudflare Pages Functions (`functions/`) com validacao estrita via Zod, sessoes opacas (`token_hash`), rate limiting e politica de arredondamento `HALF_EVEN` (ABNT NBR 5891) com valores armazenados em centavos (`*_cents`) e pontos-base (`*_bps`).
- **Banco de Dados**: Cloudflare D1 (`DB`, SQLite serverless) versionado por `migrations/`.

## Estrutura de Pastas

```text
KontKon/
├── docs/                           # PRD e Playbook de Vendas para Contadores
├── functions/                      # Cloudflare Pages Functions (API REST, Auth, D1, Rate Limit)
├── migrations/                     # Schema D1 (0001_schema.sql) e seed oficial RFB (0002_rfb_official_seed.sql)
├── public/                         # Headers de seguranca (_headers), rotas (_routes.json), .well-known e WASM DANFSe
├── src/
│   ├── domain/                     # Regras puras deterministicas de calculo e auditoria (sem I/O)
│   ├── shared/                     # Contratos TypeScript e schemas Zod (contracts.ts, validationSchemas.ts)
│   └── ...                         # Interface React (componentes, paginas e cliente WASM)
├── tests/                          # Suites unitarias e de integracao (Vitest + Playwright)
└── tools/
    └── receita-federal-rtc/        # 3 repositorios oficiais MIT da Receita Federal para auditoria tecnica
        ├── calculadora-rtc-regime-regular/
        ├── calculadora-rtc-simples-nacional/
        ├── calculadora-rtc-gerador-danfse/
        └── ORIGEM_RECEITA_FEDERAL.md
```

## Setup Local

### Pre-requisitos

- Node.js 22+ e npm
- Wrangler CLI (`npx wrangler`) para emulacao local de Cloudflare Pages Functions e D1

### Passo a Passo

1. **Instalar dependencias**:
   ```powershell
   npm install
   ```

2. **Configurar variaveis de ambiente locais**:
   Copie `.env.example` para `.dev.vars` (para uso com Wrangler) e preencha valores locais de desenvolvimento sem versionar segredos:
   ```powershell
   Copy-Item .env.example .dev.vars
   ```

3. **Aplicar migrations e seed oficial da RFB no D1 local**:
   ```powershell
   npx wrangler d1 migrations apply kontkon-db --local
   ```

4. **Executar em desenvolvimento**:
   - Frontend Vite:
     ```powershell
     npm run dev
     ```
   - Preview integrado (build + Pages Functions + D1 local):
     ```powershell
     npm run build
     npx wrangler pages dev dist
     ```

## Scripts de Qualidade e Testes

| Comando | Finalidade |
| :--- | :--- |
| `npm run build` | Verificacao de tipos (`tsc --noEmit`) e bundle de producao (`vite build`). |
| `npm run lint` | Analise estatica ESLint (`--max-warnings=0`). |
| `npm test` | Suite de testes Vitest com relatorio de cobertura (`src/domain/`, `src/shared/`, `functions/`). |
| `npm run test:integration` | Execucao dos testes de integracao em `tests/integration`. |

## Documentacao Complementar

- [PRD do Produto (`docs/PRD_KONTKON.md`)](./docs/PRD_KONTKON.md)
- [Playbook de Vendas para Contadores (`docs/PLAYBOOK_VENDAS_CONTADORES.md`)](./docs/PLAYBOOK_VENDAS_CONTADORES.md)
- [Origem dos Repositorios da Receita Federal (`tools/receita-federal-rtc/ORIGEM_RECEITA_FEDERAL.md`)](./tools/receita-federal-rtc/ORIGEM_RECEITA_FEDERAL.md)

## Conformidade e Licenciamento

Os tres repositorios de referencia em `tools/receita-federal-rtc/` sao software livre publicado pela Receita Federal do Brasil sob **Licenca MIT** (Portaria COTEC nº 342/2026), mantidos como referencia tecnica sem efeito normativo vinculante.
