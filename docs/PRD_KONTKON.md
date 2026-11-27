# PRD: KontKon SaaS (Inteligencia Tributaria e Auditoria RTC para Escritorios Contabeis)

## 1. Visao do Produto e Tese de Mercado

O **KontKon** e uma plataforma SaaS B2B desenvolvida para contadores e escritorios contabeis brasileiros operarem a transicao da Reforma Tributaria do Consumo (2026 a 2033), instituida pela **Lei Complementar nº 214/2025 (LC 214/2025)**.

Enquanto sistemas contabeis tradicionais tratam a Reforma Tributaria como uma atualizacao tardia de tabelas de impostos, o mercado contabeis enfrenta quatro pressoes imediatas a partir de 2026:

1. **Cronograma Oficial de Transicao (2026 a 2033)**:
   Em 2026 inicia a aliquota-teste de **0,9% de CBS** e **0,1% de IBS Estadual** (compensavel com PIS/COFINS). Em 2027 entra a CBS integral (**8,8%**) com extincao de PIS/COFINS e IBS simbolico de 0,1%. Entre 2029 e 2032 ocorre a reducao gradual de 10% ao ano no ICMS e ISS com subida escalonada do IBS, ate a vigencia plena do IVA Dual em 2033 (referencia aproximada de 26,5% sem ICMS/ISS).
2. **Exigencia Tecnica da NT-008 (Nota Tecnica 2025.002)**:
   Documentos fiscais eletronicos (NF-e modelo 55, NFC-e modelo 65 e NFS-e nacional) passam a exigir grupos especificos de tributacao (`IBSCBS`, `gIBSCBS`), codigos de situacao tributaria (`CST`) e classificacoes tributarias (`cClassTrib`) vinculados item a item.
3. **Risco Operacional de Rejeicao SEFAZ 1091**:
   Divergencias entre NCM/NBS, `CST`, `cClassTrib` e os valores apurados de IBS e CBS provocam rejeicao na autorizacao do documento fiscal (como a Rejeicao 1091 e validacoes correlatas de esquema), travando o faturamento do cliente na ponta.
4. **O Dilema B2B do Simples Hibrido**:
   Empresas optantes pelo Simples Nacional que vendem para contribuintes do Regime Regular (Lucro Presumido ou Lucro Real) no modelo DAS tradicional transferem credito tributario reduzido ao comprador. Na pratica, o cliente B2B passa a pagar mais caro na cadeia, pressionando fornecedores do Simples a perderem contratos ou a migrarem para o **Simples Hibrido** (recolhimento de IBS/CBS por fora do DAS com transferencia integral de credito) ou para o Regime Regular.

O KontKon transforma essa complexidade regulatoria em uma mesa de trabalho unica para o contador: diagnosticar carteiras de CNPJs, simular o melhor regime tributario com precisao matematica, corrigir cadastros NCM/NBS e auditar XMLs antes que a nota seja rejeitada na SEFAZ.

---

## 2. Modelo Unico de Usuario (`1 Conta` para `1..N CNPJs`)

O produto adota um modelo de dados e acesso focado exclusivamente no escritorio contabil:

- **Conta do Contador (`users`)**: cada assinatura cria uma conta principal vinculada ao profissional ou escritorio (`email`, `name`, `crc_register`, `office_name`), protegida por autenticacao com sessoes opacas e versionamento de token (`token_version`).
- **Carteira Multi-CNPJ (`companies`)**: sob a mesma conta, o contador cadastra e gerencia de `1` ate `N` empresas clientes (conforme limite do plano), com unicidade garantida por `(user_id, cnpj)` e validacao dos digitos verificadores do CNPJ.
- **Atributos Fiscais por Empresa**: cada CNPJ armazena `regime_atual` (`simples`, `presumido` ou `real`), `cnae_principal`, `uf_sigla`, `municipio_codigo`, `rbt12_cents` (Receita Bruta dos ultimos 12 meses) e `folha12_cents` (Folha de Salarios dos ultimos 12 meses).
- **Historico Vinculado ao Cliente**: lotes de reclassificacao (`reclassification_batches`), simulacoes de regime (`tax_simulations`) e auditorias XML (`xml_audits`) podem ser vinculados a um `company_id` especifico da carteira, formando a memoria tecnica de cada cliente atendido pelo escritorio.

Essa escolha elimina a necessidade de cadastrar usuarios finais nas empresas clientes durante a V1: o contador centraliza a operacao e entrega ao empresario o laudo ou parecer pronto.

---

## 3. Os 3 Pilares Unificados (Base Receita Federal MIT)

Em vez de criar formulas proprietarias sem lastro normativo, o KontKon unifica as regras, tabelas SQL oficiais e motores deterministicos publicados pela **Receita Federal do Brasil** sob **Licenca MIT** (Portaria COTEC nº 342/2026), preservados para auditoria tecnica em `tools/receita-federal-rtc/`:

| Repositorio Oficial RFB (MIT) | Versao / Commit de Referencia | Papel no KontKon |
| :--- | :--- | :--- |
| `calculadora-rtc-regime-regular` | `v1.7.3` (`0d4b073`) | Tabelas de `CST`, `cClassTrib`, fundamentacoes da LC 214/2025, regras NCM/NBS, aliquotas de transicao e validacao de grupos `IBSCBS` em XML. |
| `calculadora-rtc-simples-nacional` | `v1.0.2` (`a926d5a`) | Regras de calculo de IBS/CBS no Simples Nacional, Anexos I a V, enquadramento por Fator R e comparativo de aliquota efetiva vs. regime por fora. |
| `calculadora-rtc-gerador-danfse` | `v1.0.0` (`8d79e6b`) | Renderizacao deterministica do documento auxiliar DANFSe em PDF a partir do XML da NFS-e, compilado em Go WebAssembly (`danfse.wasm.gz`). |

> **Observacao Tecnica**: conforme documentado nos proprios repositorios da Receita Federal, os tres motores oficiais sao 100% deterministicos e nao utilizam IA generativa. O KontKon preserva o determinismo absoluto em todos os calculos fiscais e geracao de documentos.

### Pilar 1: Reclassificador NCM/NBS em Lote (`CST` e `cClassTrib`)

- **Objetivo**: identificar rapidamente quais itens do catalogo de mercadorias (NCM) ou servicos (NBS) de um cliente possuem reducao de aliquota na LC 214/2025 (Cesta Basica com reducao de 100%, reducoes setoriais de 60%, 50%, 40%, 30%, imunidades ou regimes especificos) e qual `CST` e `cClassTrib` devem ser parametrizados no ERP.
- **Entrada**: lote de ate 250 itens (`reclassBatchSchema`) contendo `sku`, `descricao`, `tipoItem` (`NCM` ou `NBS`), `codigoFiscal` (4 a 9 digitos numericos), `faturamentoMensalCents` e `yearRef` (2026 a 2033).
- **Processamento**:
  - Consulta as tabelas `rfb_ncm_regras`, `rfb_nbs_regras` e `rfb_classificacoes` no Cloudflare D1.
  - Calcula o imposto cheio anual versus o imposto reclassificado anual com base nas aliquotas de `rfb_aliquotas_transicao` e percentuais de reducao (`perc_red_cbs_bps`, `perc_red_ibs_uf_bps`, `perc_red_ibs_mun_bps`).
  - Sinaliza `alertaExcecao` (`is_excecao`) quando o codigo possui excecoes de enquadramento que exigem revisao da descricao fisica ou da finalidade do item.
- **Saida**: resumo financeiro (`economiaAnualCents`, total de itens reduzidos, contagem de alertas de excecao), fundamentacao legal curta por item (`fundamentacao_curta` e `anexo_numero`) e persistencia em `reclassification_batches`.

### Pilar 2: Simulador Simples DAS vs. Simples Hibrido vs. Regime Regular

- **Objetivo**: responder a pergunta comercial mais critica de empresas do Simples Nacional que vendem para outras empresas: continuar no DAS tradicional, optar pelo Simples Hibrido ou migrar para o Regime Regular (Lucro Presumido/Real).
- **Entrada (`regimeSimSchema`)**: `yearRef` (2026 a 2033), `anexoDesejado` (`I` a `V`), `rbt12Cents`, `folha12Cents`, `receitaMensalCents`, `creditosInsumosMensalCents`, `pctClientesB2bBps` (0% a 100% em pontos-base), `aliquotaIssBps` (2% a 5%) e `lucroContabilBps`.
- **Processamento**:
  - Calcula o Fator R (`folha12Cents / rbt12Cents`) e determina o `anexoEfetivo` aplicavel (tratando a migracao entre Anexo V e Anexo III quando o Fator R atinge o piso legal).
  - Modela tres cenarios paralelos (`simples_das`, `simples_hibrido` e `regime_regular`), apurando carga tributaria mensal, aliquota efetiva em `bps`, credito gerado ao adquirente B2B e custo liquido percebido pelo cliente B2B.
- **Saida (`RegimeSimResult`)**: recomendacao objetiva do regime com menor impacto ou maior competitividade B2B, economia mensal e anual em centavos, parecer tecnico textual pronto para reuniao com o cliente e registro em `tax_simulations`.

### Pilar 3: Auditor XML (NF-e 55, NFC-e 65, NFS-e) + Gerador DANFSe WebAssembly

- **Objetivo**: validar documentos fiscais antes ou depois da emissao, apontar riscos de rejeicao na SEFAZ (incluindo Rejeicao 1091 e inconsistencias da NT-008), gerar o bloco XML `<IBSCBS>` conforme as tabelas da RFB e produzir o PDF da DANFSe sem infraestrutura externa.
- **Entrada (`xmlAuditSchema`)**: conteudo XML bruto (`xmlContent` de 40 bytes a 2 MB), `yearRef`, situacao da nota (`stc`: 0, 1 ou 2) e flag de canhoto (`canhoto`).
- **Processamento**:
  - Parsing estruturado com `fast-xml-parser` identificando modelo do documento (`55`, `65` ou `NFSE`), chave de acesso, emitente, tomador e itens.
  - Validacao das regras de `CST`, `cClassTrib`, NCM/NBS e calculo das parcelas de CBS, IBS Estadual e IBS Municipal item a item.
  - Classificacao do documento em `CONFORME`, `ALERTA` ou `REJEICAO_RISCO` com lista detalhada de ocorrencias (`issues`).
  - Geracao do fragmento `generatedIbsCbsXml` pronto para integracao e renderizacao client-side do PDF DANFSe atraves do binario Go WebAssembly oficial da RFB (`public/wasm/danfse.wasm.gz` via `danfseWasm.gerarPdf`).
- **Saida**: relatorio persistido em `xml_audits`, trecho XML validado e PDF em Base64 gerado localmente no navegador.

---

## 4. Arquitetura Tecnica 100% Cloudflare Serverless (Zero VPS)

O KontKon foi desenhado para operar integralmente na borda da Cloudflare, sem maquinas virtuais (VPS), sem servidores Java/Spring Boot residentes e sem containers Docker em producao:

| Camada | Tecnologia | Funcao |
| :--- | :--- | :--- |
| Frontend SPA | React 19, TypeScript, Vite 6, Tailwind CSS v4 | Interface de trabalho do contador, formularios validados, exportacao CSV/laudo e integracao com os 3 cenarios de demonstracao. |
| Motor PDF Client-Side | Go 1.27 compilado para WebAssembly (`danfse.wasm.gz` + `wasm_exec.js`) | Executa o gerador oficial de DANFSe da Receita Federal diretamente no browser do usuario, com latencia zero de servidor e sem custo de CPU em nuvem. |
| Backend Serverless | Cloudflare Pages Functions (`functions/`) | Endpoints REST tipados, autenticacao, controle de sessao, validacao Zod, rate limiting e orquestracao de regras de negocio. |
| Banco de Dados | Cloudflare D1 (`DB`, SQLite serverless) | Armazena usuarios, sessoes, empresas, batches, simulacoes, auditorias, consentimentos LGPD e o catalogo oficial da RFB (`migrations/0001_schema.sql` e `0002_rfb_official_seed.sql`). |

### Segregacao em 3 Gavetas

A base de codigo segue separacao estrita de responsabilidades para manter arquivos enxutos, auditaveis e faceis de testar:

1. **Gaveta 1 - Interface e Apresentacao (`src/`)**: componentes React, visualizacao de resultados, formatacao monetaria (`formatBrlFromCents`) e interacao com o runtime WebAssembly. Nao executa calculos tributarios criticos nem acessa SQL diretamente.
2. **Gaveta 2 - Regras de Dominio (`src/domain/` e `src/shared/`)**: contratos compartilhados (`contracts.ts`), schemas de validacao (`validationSchemas.ts`) e funcoes puras deterministicas para calculos, arredondamentos e auditoria XML, cobertas por testes unitarios em Vitest.
3. **Gaveta 3 - Dados, Borda e Seguranca (`functions/` e `migrations/`)**: autenticacao, hash de sessao e IP, queries parametrizadas no D1, rate limit e gravacao de logs de auditoria e consentimento.

### Politica Numerica ABNT NBR 5891 (`HALF_EVEN`)

Seguindo a especificacao de `ArredondamentoUtils.java` dos repositorios oficiais da Receita Federal:

- **Zero Ponto Flutuante em Armazenamento**: todos os valores monetarios trafegam e sao persistidos como inteiros em centavos (`*_cents`), e todas as aliquotas/percentuais como inteiros em pontos-base (`*_bps`, onde `10000` equivale a `100,00%`).
- **Aritmetica Exata e Arredondamento Unico**: calculos intermediarios preservam precisao total; apenas os valores publicados nos campos fiscais sao arredondados uma unica vez para 2 casas decimais (valores monetarios) ou 2 a 4 casas (aliquotas) usando **`HALF_EVEN`** (arredondamento bancario conforme ABNT NBR 5891, no qual empates exatos de `.5` arredondam para o algarismo par).
- **Fechamento de Somas e Rateio**: o total de uma nota ou lote corresponde exatamente a soma das parcelas publicadas, distribuindo eventuais diferencas de centavos pelos maiores restos em ordem deterministica.

---

## 5. Seguranca (OWASP) e Conformidade Legal (LGPD / Marco Civil)

- **Autenticacao e Sessoes**: senhas exigem minimo de 12 caracteres (`registerSchema`). Sessoes sao armazenadas apenas por `token_hash` na tabela `sessions`, com expiracao por ociosidade (`idle_expires_at`), expiracao absoluta (`expires_at`), revogacao explicita (`revoked_at`) e invalidacao global por `token_version`.
- **Protecao contra Forca Bruta**: controle de taxa nativo em D1 via tabela `rate_limits` (`bucket_key`, `hits`, `reset_at_epoch`).
- **Prevencao de Injecao (CWE-89) e Mass Assignment**: todas as consultas D1 utilizam prepared statements parametrizados e todas as entradas JSON passam por schemas `.strict()` do Zod com normalizacao Unicode (`NFC`) e bloqueio de caracteres de controle.
- **Protecao contra CSV Formula Injection**: exportacoes tabulares utilizam `escapeCsvCell` (`src/shared/validationSchemas.ts`), prefixando celulas iniciadas por `=`, `+`, `-`, `@`, `\t` ou `\r`.
- **Blindagem HTTP (`public/_headers`)**: configuracao de `Strict-Transport-Security` (HSTS com preload), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Cross-Origin-Opener-Policy: same-origin` e `Content-Security-Policy` restritiva (`object-src 'none'`, `frame-ancestors 'none'`, `script-src 'self' 'wasm-unsafe-eval'`).
- **Divulgacao Responsavel**: endpoints padrao em `public/.well-known/security.txt` e `public/.well-known/change-password`.
- **LGPD (Art. 18) e Marco Civil da Internet**:
  - Coleta granular de consentimento antes de qualquer telemetria opcional na tabela `consent_logs` (`anon_id`, `policy_version`, `categories_json`, `ip_hash`, `consented_at_utc`).
  - Registros de acesso e operacoes criticas em `audit_logs` com IP anonimizado por hash (`ip_hash`), preservando rastreabilidade minima de 6 meses conforme o Marco Civil sem expor IPs em texto claro em logs operacionais.
  - Chaves estrangeiras com `ON DELETE CASCADE` nos dados do titular da conta para atendimento efetivo do direito de eliminacao previsto no Art. 18 da LGPD.

---

## 6. Metricas de Sucesso e Roadmap

### Metricas Principais

- **North Star Metric**: numero de CNPJs unicos da carteira com pelo menos um diagnostico completo concluido no mes (lote de reclassificacao, simulacao comparativa ou auditoria XML).
- **Ativacao**:
  - Taxa de usuarios que concluem a primeira simulacao ou auditoria (propria ou via cenario de demonstracao) na primeira sessao.
  - Percentual de contas que cadastram o 1º CNPJ real em ate 24 horas apos o registro.
- **Retencao e Expansao**:
  - Retencao mensal (Logo Retention) de escritorios pagantes.
  - Media de CNPJs ativos por conta vs. capacidade contratada do plano (gatilho natural de upgrade do Starter para o Pro e Rede Contabil).

### Roadmap de Evolucao

| Fase | Escopo | Entregas Principais |
| :--- | :--- | :--- |
| **V1 (Atual)** | Base unificada Serverless para o Contador | Conta unica com carteira de `1..N` CNPJs; 3 pilares deterministicos baseados na RFB (`v1.7.3`, `v1.0.2`, `v1.0.0`); seed oficial D1; DANFSe em WebAssembly client-side; 3 cenarios de demonstracao de 1 clique; conformidade OWASP e LGPD. |
| **V2 (Escala Consultiva)** | Automacao de Carteira e Entrega ao Cliente | Importacao em lote de XMLs e cadastros via integracao e-CAC / DF-e SEFAZ (com procuracao eletronica); geracao automatica de **Laudo de Transicao Tributaria** em PDF white-label com logotipo e CRC do escritorio; sincronizacao automatizada de releases oficiais da RFB. |
| **V3 (Ecossistema ERP)** | Integracao Continua Pre-Transmissao | API REST autenticada e webhooks bidirecionais para ERPs contabeis e emissores de notas, validando `CST`, `cClassTrib` e calculos `IBSCBS` antes da transmissao do XML a SEFAZ. |
