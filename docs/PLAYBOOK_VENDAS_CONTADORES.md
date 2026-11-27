# Playbook de Vendas: KontKon para Contadores e Escritorios Contabeis

## 1. Como o KontKon Funciona no Dia a Dia do Escritorio

O KontKon foi desenhado para encaixar na rotina do setor fiscal e consultivo sem exigir equipe de TI, servidores locais ou configuracao de planilhas complexas. O fluxo operacional completo leva poucos minutos por cliente:

1. **Cadastro da Carteira (Conta Unica -> N CNPJs)**: o escritorio acessa sua conta unica e cadastra o CNPJ do cliente (regime atual, UF, CNAE, faturamento dos ultimos 12 meses e folha de pagamento de 12 meses).
2. **Saneamento NCM/NBS em Lote (Pilar 1)**: o analista sobe ou cola os itens mais representativos do cliente (NCM de mercadorias ou NBS de servicos). O KontKon cruza com as tabelas oficiais da LC 214/2025, devolve o `CST` e `cClassTrib` recomendados, sinaliza excecoes que pedem conferencia e estima a economia anual.
3. **Simulacao Estrategica de Regime (Pilar 2)**: para clientes do Simples Nacional que vendem para outras empresas (B2B), o contador informa faturamento mensal, creditos de insumos, folha e percentual de clientes B2B. Em segundos, o sistema compara **Simples DAS Tradicional**, **Simples Hibrido** e **Regime Regular**, apontando qual opcao protege a margem e mantem o cliente competitivo na cadeia.
4. **Auditoria de XML e DANFSe (Pilar 3)**: antes de liberar o faturamento no ERP do cliente ou durante a conferencia mensal, o escritorio valida o XML de NF-e, NFC-e ou NFS-e contra as regras da NT-008 e Rejeicao SEFAZ 1091, obtem o bloco XML `<IBSCBS>` corrigido e gera a DANFSe em PDF diretamente no navegador via WebAssembly oficial da Receita Federal.
5. **Entrega Consultiva Faturavel**: com os numeros auditados, o contador apresenta ao empresario um diagnostico claro com impacto financeiro real em reais, justificando novos honorarios consultivos.

---

## 2. Posicionamento e Ancoragem de Preco

Nunca venda o KontKon como "mais uma despesa mensal de software". Contador ja paga ERP contabil, folha, emissor, certificado e mensageria; se a conversa parecer custo fixo, a venda trava.

### A Tese de Ancoragem: Centro de Receita, Nao Centro de Custo

O contador nao "gasta" R$ 297 a R$ 597 por mes no KontKon. Ele usa o KontKon como infraestrutura tecnica para **faturar de R$ 1.500 a R$ 4.000 por cada Laudo de Transicao Tributaria** vendido para a propria carteira de clientes ativos.

Compare os numeros na conversa comercial:

- **Ticket medio de 1 Laudo de Transicao Tributaria**: R$ 2.000 (variando de R$ 1.500 para micro/pequenas empresas a R$ 4.000 para operacoes B2B com catalogo extenso).
- **Custo da assinatura Escritorio Pro**: R$ 597/mes.
- **Payback imediato**: **1 unico laudo** fechado no mes paga **3,3 meses** da assinatura inteira.
- **Potencial de receita em uma carteira de 40 CNPJs**: se o escritorio converter apenas 10 clientes (25% da base) com laudo a R$ 2.000, gera **R$ 20.000 de faturamento extra** no trimestre usando a mesma equipe que ja possui, alem de blindar a carteira contra perda de clientes para concorrentes mais proativos.

---

## 3. Tabela de Planos Sugerida

| Plano | Mensalidade | Limite da Carteira | Perfil Ideal de Escritorio | Ancoragem de Retorno |
| :--- | :--- | :--- | :--- | :--- |
| **Basico / Starter** | **R$ 297/mes** | Ate **15 CNPJs** | Contador autonomo ou escritorio enxuto validando os primeiros diagnosticos e laudos B2B. | 1 laudo de R$ 1.500 cobre 5 meses de assinatura. |
| **Escritorio Pro** | **R$ 597/mes** | Ate **60 CNPJs** | Escritorio estruturado que atende PMEs do Simples, Presumido e Real e vende planejamento da Reforma Tributaria. | 1 laudo de R$ 2.500 cobre mais de 4 meses do plano. |
| **Rede Contabil** | **R$ 1.197/mes** | Ate **200 CNPJs** | Redes contabeis, BPOs financeiros e escritorios com alto volume de auditagem XML e multiplas carteiras setoriais. | 1 projeto de carteira de R$ 4.000 paga mais de 3 meses completos. |

---

## 4. Scripts Prontos para Copiar e Colar

### 4.1 Mensagem 1 de WhatsApp (Abertura Cirurgica, Sem Parecer Spam)

> Ola, [Nome]. Tudo bem?
> Aqui e [Seu Nome]. Vi que o [Nome do Escritorio] atende empresas do comercio/servicos em [Cidade/UF] e queria te fazer uma pergunta direta de bastidor fiscal:
> Voce ja esta usando algum simulador oficial da LC 214/2025 para mostrar aos seus clientes do Simples que vendem B2B quanto de cliente eles podem perder se ficarem no DAS tradicional vs. Simples Hibrido?
> Montamos o KontKon justamente em cima dos motores MIT da Receita Federal para o contador rodar esse diagnostico e auditar XML da NT-008 em 5 minutos, vendendo isso como Laudo de Transicao Tributaria por R$ 1.500 a R$ 4.000 por CNPJ.
> Faz sentido eu te mostrar em 7 minutos com 3 simulacoes prontas na tela?

### 4.2 Roteiro de Audio de 45 Segundos (WhatsApp)

> "Fala [Nome], tudo certo? Aqui e [Seu Nome], estou te mandando um audio rapido de 40 segundos para nao te tomar tempo.
> Todo contador com quem eu converso esta vendo o mesmo problema chegar para 2026: o cliente do Simples que vende para empresa do Lucro Real ou Presumido vai comecar a perder contrato porque nao transfere credito cheio no DAS, e as notas ja estao exigindo `CST` e `cClassTrib` da NT-008 com risco de Rejeicao 1091.
> A gente pegou os 3 repositorios oficiais da Receita Federal e colocou tudo num painel unico por CNPJ, onde voce reclassifica NCM e NBS em lote, compara Simples DAS vs. Hibrido vs. Regular e audita o XML na hora.
> O mais legal e o modelo de negocio: escritorios estao usando isso para cobrar de mil e quinhentos a quatro mil reais por Laudo de Transicao Tributaria do proprio cliente. Se voce tiver 7 minutos essa semana, abro na tela os 3 cenarios reais para voce avaliar. Que dia fica melhor para voce?"

### 4.3 Script de Cold Call (Para Passar pela Recepcao e Chegar ao Decisor)

**Na recepcao:**
> "Bom dia, [Nome da Recepcionista]. Aqui e [Seu Nome]. Eu preciso falar rapidamente com o socio responsavel pela area fiscal ou planejamento tributario do escritorio sobre a adequacao dos clientes a Nota Tecnica 008 e as tabelas de `cClassTrib` da Reforma Tributaria. Quem cuida dessa frente ai com voces hoje?"

*(Se pedirem para enviar por e-mail antes)*
> "Com certeza envio o resumo por e-mail. Antes de mandar para a caixa geral, voce consegue confirmar o nome e o melhor horario para eu falar 2 minutos com o [Nome do Socio/Coordenador] sobre o simulador do Simples Hibrido B2B?"

**Com o contador decisor na linha:**
> "[Nome], obrigado por atender. Vou ser bem objetivo: estou falando com escritorios que tem clientes no Simples vendendo para outras empresas e precisam precificar um servico de transicao para a LC 214/2025 sem depender de planilha caseira.
> Nos unificamos os motores oficiais da Receita Federal em uma conta unica multi-CNPJ que compara DAS, Simples Hibrido e Regime Regular, reclassifica NCM/NBS e audita XML contra a Rejeicao 1091.
> Voce prefere que eu te mostre em uma chamada rapida de 7 minutos hoje as [horario A] ou amanha as [horario B]?"

### 4.4 Roteiro de Call de Demonstracao em 7 Minutos (Usando os 3 Cenarios de Demo)

O objetivo da call nao e fazer treinamento de ferramenta; e provar em 7 minutos que o contador consegue gerar um entregavel tecnico de alto valor para vender ao cliente.

- **Minuto 0:00 a 1:00 (Contexto e Dor da Carteira)**
  Pergunte quantos CNPJs o escritorio atende hoje e quantos vendem B2B no Simples Nacional. Reforce que a apresentacao sera guiada nos 3 cenarios de 1 clique ja carregados no KontKon.
- **Minuto 1:00 a 3:00 (Cenario 1: Reclassificador NCM/NBS em Lote)**
  Clique no Cenario 1 de demonstracao. Mostre o lote sendo cruzado contra as tabelas oficiais da LC 214/2025, destacando: (1) `CST` e `cClassTrib` exatos, (2) identificacao automatica de reducoes de aliquota e alertas de excecao, (3) economia anual calculada em reais para abrir a primeira pagina do laudo do cliente.
- **Minuto 3:00 a 5:00 (Cenario 2: Simulador Simples DAS vs. Hibrido vs. Regular)**
  Clique no Cenario 2 de demonstracao. Mostre o calculo automatico do Fator R e o comparativo lado a lado das tres opcoes, apontando o campo de **credito gerado ao cliente B2B** e o **custo liquido para o comprador**. Frise: *"E esse grafico e esse parecer tecnico que justificam voce cobrar R$ 2.500 do seu cliente por um estudo tributario."*
- **Minuto 5:00 a 6:00 (Cenario 3: Auditor XML NT-008 + DANFSe WASM)**
  Clique no Cenario 3 de demonstracao. Mostre o XML sendo auditado contra risco de Rejeicao SEFAZ 1091, a geracao instantanea da tag `<IBSCBS>` pronta e o download/visualizacao do PDF da DANFSe gerado na hora no proprio navegador.
- **Minuto 6:00 a 7:00 (Ancoragem e Fechamento)**
  Apresente os planos (`Starter R$ 297` ate 15 CNPJs ou `Escritorio Pro R$ 597` ate 60 CNPJs):
  *"Voce atende [X] empresas hoje. Se voce vender um Laudo de Transicao Tributaria a R$ 2.000 para apenas 2 clientes neste mes, voce fatura R$ 4.000 e o plano anual praticamente se paga no primeiro trimestre. Quer comecar no plano Pro de 60 CNPJs ou prefere validar primeiro no Starter de 15 CNPJs?"*

---

## 5. Matriz de Contorno das 6 Objecoes Mais Comuns

| Objecao do Contador | O que ele realmente pensa | Resposta Pronta (Sem Confronto) | Gancho de Retorno |
| :--- | :--- | :--- | :--- |
| **1. "Meu sistema ERP / Dominio ja faz isso."** | Medo de retrabalho e de pagar duas ferramentas para a mesma rotina fiscal. | "O ERP contabil e excelente para fechar a guia e transmitir a obrigacao mensal depois que o fato ja aconteceu. Ele nao foi feito para voce sentar com o cliente e comparar Simples DAS vs. Hibrido com percentual B2B, nem para gerar um estudo de reclassificacao NCM/NBS antes de parametrizar o emissor do cliente." | "Inclusive, o XML `<IBSCBS>` gerado pelo KontKon serve justamente para voce entregar a parametrizacao exata para o ERP do seu cliente." |
| **2. "A calculadora da Receita Federal e gratuita."** | Duvida sobre por que pagar se os repositorios da RFB sao abertos. | "Verdade, os motores base da RFB sao MIT e gratuitos, mas exigem subir servicos Java 25 com Flyway, banco SQLite local e servico Go separado para DANFSe, sem cadastro de carteira de CNPJs, sem simulacao B2B do Simples Hibrido e sem historico por cliente. Nos empacotamos as regras oficiais da RFB em uma mesa multi-CNPJ pronta para gerar receita consultiva." | "Posso te mostrar em 2 minutos como voce sobe um lote de NCM e fecha o comparativo B2B sem instalar nada no servidor do escritorio?" |
| **3. "2026 e so ano teste, nao vai dar imposto agora."** | Tendencia a empurrar o projeto para 2027 para priorizar entregas imediatas. | "Na guia compensavel sim, mas na nota fiscal a mudanca comeca em 2026 com destaque das tags da NT-008 e risco de rejeicao na SEFAZ, alem de que os compradores B2B ja estao renegociando contratos de fornecimento para 2027 agora. Quem esperar a virada do ano perde o timing de vender o laudo enquanto o concorrente ja esta abordando o cliente." | "Com os 3 cenarios prontos do KontKon, voce nao precisa parar o operacional para comecar a ofertar esse diagnostico hoje." |
| **4. "Meus clientes sao todos Simples Nacional."** | Acha que a Reforma Tributaria so afeta Lucro Real e Presumido. | "Esse e exatamente o maior risco escondido da sua carteira. Pela LC 214/2025, se o seu cliente do Simples vende para empresas do Regime Regular, ele entra no dilema do Simples Hibrido: ou recolhe IBS/CBS por fora para dar credito ao comprador, ou fica mais caro que o concorrente. Sem simular isso, o cliente descobre o problema quando perde uma grande venda." | "Deixe eu rodar o Cenario 2 com os dados de um cliente seu do Anexo III ou I para voce ver a diferenca no custo liquido B2B." |
| **5. "Minha equipe nao tem tempo."** | Equipe fiscal sobrecarregada com fechamento mensal. | "Justamente porque o time esta sem tempo que voce nao pode depender de planilhas manuais para estudar a LC 214/2025 item por item. No KontKon, um analista junior sobe o lote ou o XML em menos de 3 minutos e ja entrega o parecer tecnico pronto para voce revisar e assinar." | "Um unico laudo vendido por R$ 2.000 paga meses da ferramenta e libera horas da sua equipe tecnica." |
| **6. "Esta caro."** | Esta comparando R$ 297 ou R$ 597 com software utilitario, nao com faturamento consultivo. | "Se fosse so para consultar uma tabela, seria caro mesmo. Mas olhando pelo lado comercial: o plano Pro custa R$ 597 para ate 60 CNPJs, o que da menos de R$ 10 por empresa por mes. Se voce cobrar apenas R$ 1.500 por um unico Laudo de Transicao Tributaria usando o sistema, voce ja lucrou quase R$ 1.000 no primeiro mes e pagou a ferramenta." | "Voce prefere validar essa conta primeiro no plano Starter de R$ 297 com seus 15 principais clientes B2B?" |
