# Kommo Totalizador de Produtos & Gerador de Pedidos em PDF - Versão 3.0

![Versão](https://img.shields.io/badge/vers%C3%A3o-3.0-blue.svg)
![Manifest](https://img.shields.io/badge/manifest-v3-green.svg)
![Plataforma](https://img.shields.io/badge/compatibilidade-Kommo%20%2F%20amoCRM-orange.svg)

Extensão para Google Chrome projetada para otimizar a gestão de produtos, cálculo de orçamentos e emissão de pedidos de venda em PDF diretamente dentro do **Kommo CRM** (antigo amoCRM).

---

## 🚀 O que há de novo na Versão 3.0 (Multi-Tenant Universal)

Anteriormente dependente de IDs estáticos de campos personalizados, a extensão agora realiza uma **varredura dinâmica por palavras-chave** nos rótulos (labels) da página, permitindo que seja instalada e utilizada em qualquer conta do Kommo sem configurações complexas.

---

## ✨ Principais Funcionalidades

- **🔍 Mapeamento Dinâmico por Labels (Multi-Tenant):** Busca automática dos dados do cliente (CPF/CNPJ, Endereço, Cidade, CEP, Meio e Condição de Pagamento) identificando os nomes dos campos na tela.
- **🧮 Soma Automática em Tempo Real:** Varre os produtos vinculados ao card do lead e calcula o subtotal e o total geral considerando quantidades e tabelas de preços.
- **💵 Formatação e Tratamento BRL (R$):** Ajusta e padroniza separadores decimais (pontos e vírgulas) e ignora sufixos do sistema (como `(Preço)` ou `(Atacado)`) para evitar erros de cálculo.
- **📍 Tratamento Inteligente de Endereços:** Concatena rua, bairro, cidade, estado e CEP com inteligência na gestão do número do imóvel (prioridade ao campo dedicado e remoção de duplicidades).
- **⚡ Lançamento Direto no Card:** Botão **"Lançar Total"** que atualiza o orçamento/valor da venda do negócio (`lead_card_budget` / `lead[PRICE]`) com apenas um clique.
- **📄 Geração Vetorial de Pedidos em PDF:**
  - **📥 Baixar Pedido:** Gera arquivos `.pdf` vetoriais instantâneos via `jsPDF`, mantendo os textos selecionáveis, sem travamentos de aba e com quebra automática de linha para produtos com nomes extensos.
  - **🖨️ Imprimir Pedido:** Dispara o fluxo nativo de impressão do navegador.
- **🖼️ Logomarca Personalizada:** Carregamento automático e centralizado da logo da empresa (`logo.png`) no cabeçalho do pedido.

---

## 📁 Estrutura do Repositório

```text
├── manifest.json       # Configurações do Manifest V3 e permissões do Chrome
├── content.js          # Script principal com a lógica de busca por labels, cálculo e PDF
├── jspdf.umd.min.js    # Biblioteca local para geração vetorial do PDF
├── logo.png            # Logomarca da empresa exibida nos pedidos
└── icone.png           # Ícone da extensão no navegador
```

---
## 🎨 Como personalizando a Logomarca do pedido?

Para usar a logo da sua empresa nos pedidos em PDF:
1. Substitua o arquivo `logo.png` na pasta da extensão pela imagem da sua empresa em formato PNG (com fundo transparente).
2. Acesse `chrome://extensions/` e clique no ícone de **Recarregar** na caixa da extensão.

---
## ⚙️ Personalizando os Campos da Sua Conta (Palavras-Chave)

A extensão identifica os dados do cliente lendo os títulos (labels) exibidos na tela do Kommo. Caso a sua empresa utilize nomes diferentes para os campos personalizados (por exemplo, usar *"Doc. Cliente"* em vez de *"CPF/CNPJ"* ou *"UF"* em vez de *"Estado"*), você pode adicionar essas variações no código.

### Como ajustar:

1. Abra o arquivo **`content.js`** em qualquer editor de código (como VS Code ou Bloco de Notas).
2. Localize o início da função `gerarPDFOrcamento()`.
3. Adicione ou modifique os termos entre aspas dentro das listas das variáveis:

```javascript
// Exemplo: Adicionando "doc_cliente" e "tax_id" na busca de CPF/CNPJ
const cpfCnpj = buscarValorPorLabelEId(['cpf', 'cnpj', 'documento', 'doc_cliente', 'tax_id'], '3220246');

// Exemplo: Adicionando "logradouro_principal" na busca de Rua
const rua = buscarValorPorLabelEId(['rua', 'logradouro', 'endereço', 'endereco', 'logradouro_principal'], '3220262');
```
---
## 🛠️ Como Instalar no Google Chrome

1. **Obter os arquivos:**
   - Faça o clone do repositório ou baixe o arquivo ZIP através do botão **Code > Download ZIP** e extraia na sua máquina.

2. **Abrir o Gerenciador de Extensões:**
   - Abra o navegador Google Chrome e navegue até `chrome://extensions/`.

3. **Ativar o Modo do Desenvolvedor:**
   - No canto superior direito, ative a opção **Modo do desenvolvedor**.

4. **Carregar a Extensão:**
   - Clique em **Carregar sem compactação** (*Load unpacked*) no canto superior esquerdo.
   - Selecione a pasta onde se encontram os arquivos do projeto (`manifest.json`, `content.js`, etc.).

5. **Utilização:**
   - Acesse qualquer card de lead/negócio no Kommo.
   - O painel do **Totalizador de Produtos** será exibido automaticamente abaixo da lista de produtos vinculados.

---
## 📝 Licença

Este projeto está sob a licença MIT. Sinta-se livre para utilizar, modificar e distribuir.
