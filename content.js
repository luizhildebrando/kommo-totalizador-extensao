(function() {
    'use strict';

    // --- 1. VALIDAÇÃO DE URL EM TEMPO REAL ---
    function URLPermitida() {
        const url = window.location.href;
        if (/\.kommo\.com\/(contacts|companies)\//i.test(url) || /\.amocrm\.com\/(contacts|companies)\//i.test(url)) {
            return false;
        }
        return true;
    }

    let valorTotalAtual = 0;

    // --- 2. FUNÇÃO ÚNICA: Trata e formata preços ---
    function formatarEObterPreco(elemento) {
        if (!elemento) return 0;

        let textoOriginal = elemento.innerText || elemento.textContent || "0";
        let textoSemParenteses = textoOriginal.replace(/\(.*?\)/g, '').trim();

        const textoSemMoeda = textoSemParenteses.replace(/r\$/gi, '');
        if (/[a-zA-ZÀ-ÿ]/.test(textoSemMoeda)) return 0;

        let textoLimpo = textoSemParenteses.replace(/\s+/g, '').replace(/[^\d,.-]/g, '');

        if (textoLimpo.includes(',') && textoLimpo.includes('.')) {
            textoLimpo = textoLimpo.replace(/\./g, '').replace(',', '.');
        } else if (textoLimpo.includes(',')) {
            textoLimpo = textoLimpo.replace(',', '.');
        }

        const precoNumero = parseFloat(textoLimpo) || 0;

        if (precoNumero > 0) {
            const precoFormatadoBRL = precoNumero.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
            if (!textoOriginal.includes('(') && elemento.textContent !== precoFormatadoBRL) {
                elemento.textContent = precoFormatadoBRL;
                if (elemento.hasAttribute('title')) elemento.setAttribute('title', precoFormatadoBRL);
            }
        }
        return precoNumero;
    }

    // --- 3. FORMATADOR DE LISTAS AUXILIARES ---
    function formatarListasAuxiliares() {
        const itensDropdown = document.querySelectorAll('.catalog-fields__container .control--select--list--item .control--select--list--item-inner');
        itensDropdown.forEach(el => {
            if (!el.classList.contains('control--select--list--item-inner-small')) {
                formatarEObterPreco(el);
            }
        });

        const itensBusca = document.querySelectorAll('.catalog-fields__container--search-res .catalog-fields__text--price');
        itensBusca.forEach(el => formatarEObterPreco(el));
    }

    // --- 4. NOVO: BUSCA DINÂMICA UNIVERSAL (MULTI-TENANT) ---
    function buscarValorPorLabelEId(palavrasChave, idFallback) {
        const camposNaTela = document.querySelectorAll('.linked-form__field');
        
        // Etapa 1: Varredura Dinâmica pelo nome da Label
        for (let campo of camposNaTela) {
            const labelEl = campo.querySelector('.linked-form__field__label');
            if (!labelEl) continue;

            const textoLabel = labelEl.innerText.toLowerCase().trim();
            const encontrou = palavrasChave.some(chave => textoLabel.includes(chave));

            if (encontrou) {
                const input = campo.querySelector('input[type="text"], input[type="number"], textarea');
                if (input && input.value.trim() !== '') return input.value.trim();

                const btnSelect = campo.querySelector('.control--select--button-inner');
                if (btnSelect && btnSelect.innerText.trim() !== '') return btnSelect.innerText.trim();
            }
        }

        // Etapa 2: Fallback pelo ID estático (Garante funcionamento na conta original Lbbio)
        if (idFallback) {
            const inputFallback = document.querySelector(`input[name="CFV[${idFallback}]"]`) || document.querySelector(`textarea[name="CFV[${idFallback}]"]`);
            if (inputFallback && inputFallback.value.trim() !== '') return inputFallback.value.trim();
            
            const divFallback = document.querySelector(`div.linked-form__field[data-id="${idFallback}"]`);
            if (divFallback) {
                const btnSelect = divFallback.querySelector('.control--select--button-inner');
                if (btnSelect && btnSelect.innerText.trim() !== '') return btnSelect.innerText.trim();
            }
        }

        return '';
    }

    // --- 5. FUNÇÃO: GERAR E BAIXAR PDF DO PEDIDO ---
    function gerarPDFOrcamento() {
        
        // 1. CAPTURAR DADOS COM BUSCA DINÂMICA E FALLBACKS
        let nomeLead = buscarValorPorLabelEId(['razão social', 'razao social', 'nome completo', 'nome do cliente', 'nome cliente', 'Nome Fantasia', 'nome abreviado', 'apelido'], '3220248');
        if (!nomeLead) {
            const textareaNomeFallback = document.querySelector('textarea[name="lead[NAME]"]');
            nomeLead = (textareaNomeFallback && textareaNomeFallback.value.trim() !== '') ? textareaNomeFallback.value.trim() : 'Cliente';
        }

        const cpfCnpj = buscarValorPorLabelEId(['cpf', 'cnpj', 'documento'], '3220246') || 'Não informado';
        const rua = buscarValorPorLabelEId(['rua', 'logradouro', 'endereço', 'endereco'], '3220262');
        const numero = buscarValorPorLabelEId(['número', 'numero', 'nº', 'num'], '3454268');
        const bairro = buscarValorPorLabelEId(['bairro', 'distrito'], '3220264');
        const cidade = buscarValorPorLabelEId(['cidade', 'município', 'municipio'], '3220258');
        const estado = buscarValorPorLabelEId(['estado', 'uf', 'província'], '3220260');
        const cep = buscarValorPorLabelEId(['cep', 'código postal'], '3220266');

        let condicaoPagamento = buscarValorPorLabelEId(['condição de pagamento', 'condicao de pagamento', 'condição comercial', 'condicao comercial'], '3315432') || 'Não informada';
        let meioPagamento = buscarValorPorLabelEId(['meio de pagamento', 'forma de recebimento', 'forma de pagamento'], '3321052') || 'Não informado';

        // LÓGICA DE ENDEREÇO (Prioridade ao campo número)
        let ruaFormatada = rua;
        if (numero) {
            const ruaSemNumero = rua.replace(/(?:,\s*|\s+|-?\s*)(?:n[ºo°]?|num|número)?\s*\d+[a-z]?$/i, '').trim();
            ruaFormatada = ruaSemNumero ? `${ruaSemNumero}, nº ${numero}` : `nº ${numero}`;
        }

        let partesEndereco = [];
        if (ruaFormatada) partesEndereco.push(ruaFormatada);
        if (bairro) partesEndereco.push(`Bairro: ${bairro}`);
        if (cidade) partesEndereco.push(`${cidade}${estado ? ' - ' + estado : ''}`);
        if (cep) partesEndereco.push(`CEP: ${cep}`);

        const enderecoCompleto = partesEndereco.length > 0 ? partesEndereco.join(', ') : 'Endereço não informado';

        // 2. CAPTURAR PRODUTOS
        const produtos = document.querySelectorAll('.catalog-fields__container.js-catalog-element-container');
        if (produtos.length === 0) {
            alert('Nenhum produto encontrado na lista deste card.');
            return;
        }

        let listaProdutosCalculados = [];
        let linhasTabelaHTML = '';
        let somaTotal = 0;

        produtos.forEach(produto => {
            const elCodigo = produto.querySelector('.catalog-fields__text--sku, .catalog-fields__text--code, .catalog-fields__text--article');
            const codigo = elCodigo ? elCodigo.innerText.trim() : '-';

            const elNome = produto.querySelector('.catalog-fields__text--name.js-catalog-element-in_card-modal-opener');
            const nome = elNome ? elNome.innerText.trim() : 'Produto sem nome';

            const elementoPreco = produto.querySelector('.control--select--button-inner, .catalog-fields__text--price');
            const preco = formatarEObterPreco(elementoPreco);

            const inputQuantidade = produto.querySelector('input[name="quantity"]');
            const quantidade = inputQuantidade ? (parseFloat(inputQuantidade.value) || 1) : 1;

            const subtotal = preco * quantidade;
            somaTotal += subtotal;

            const precoFormat = preco.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            const subtotalFormat = subtotal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

            listaProdutosCalculados.push({ codigo, nome, quantidade, precoFormat, subtotalFormat });

            linhasTabelaHTML += `
                <tr>
                    <td class="center code-col">${codigo}</td>
                    <td class="prod-name">${nome}</td>
                    <td class="center">${quantidade}</td>
                    <td class="right">R$ ${precoFormat}</td>
                    <td class="right fw-bold">R$ ${subtotalFormat}</td>
                </tr>
            `;
        });

        const totalFormatado = somaTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        const nomeArquivoPDF = `Pedido_${nomeLead.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;

        // 3. ABRIR JANELA DE VISUALIZAÇÃO
        const janelaPdf = window.open('', '_blank');
        if (!janelaPdf) {
            alert('A abertura de janela foi bloqueada. Permita pop-ups neste navegador.');
            return;
        }

        const logoUrl = chrome.runtime.getURL('logo.png');

        const doc = janelaPdf.document;
        doc.open();
        doc.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Pedido - ${nomeLead}</title>
                <style>
                    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 20px; color: #333; background: #fff; }
                    #conteudo-pedido { padding: 10px; background: #fff; }
                    .header { margin-bottom: 20px; border-bottom: 2px solid #173647; padding-bottom: 15px; }
                    .header h1 { color: #173647; margin: 0 0 10px 0; font-size: 24px; }
                    .info-grid { margin-top: 10px; width: 400px; }
                    .info-grid p { font-size: 13px; color: #444; margin: 8px 0; }
                    table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 12px; }
                    th, td { border-bottom: 1px solid #ddd; padding: 8px 10px; }
                    th { background-color: #f4f5f7; color: #173647; text-align: left; text-transform: uppercase; font-size: 11px; }

                    #logoEmpresa { max-width: 250px; display: block; margin: 0 auto 20px auto; }

                    tr { page-break-inside: avoid; page-break-after: auto; }
                    .total-box {
                        page-break-inside: avoid;
                        margin-top: 25px;
                        text-align: right;
                        font-size: 18px;
                        color: #173647;
                        background: #f4f5f7;
                        padding: 15px;
                        border-radius: 6px;
                        border-left: 4px solid #173647;
                    }

                    .center { text-align: center; }
                    .right { text-align: right; }
                    .fw-bold { font-weight: bold; }
                    .code-col { font-family: monospace; font-size: 11px; color: #555; }
                    .prod-name { font-weight: 500; }
                    
                    .acoes-container { margin-top: 30px; text-align: center; display: flex; justify-content: center; gap: 15px; }
                    .btn-acao { padding: 12px 24px; color: white; border: none; border-radius: 4px; font-size: 15px; cursor: pointer; font-weight: bold; transition: background 0.2s; }
                    .btn-baixar { background: #173647; }
                    .btn-baixar:hover { background: #2c3e50; }
                    .btn-imprimir { background: #4c8bf7; }
                    .btn-imprimir:hover { background: #3a78e5; }

                    @media print {
                        .no-print { display: none !important; }
                        body { padding: 0; }
                        #conteudo-pedido { padding: 0; }
                    }
                </style>
            </head>
            <body>
                <div id="conteudo-pedido">
                    <img id="logoEmpresa" src="${logoUrl}" crossorigin="anonymous">
                    <div class="header">
                        <h1>Resumo do Pedido</h1>
                        <div class="info-grid">
                            <p>Cliente: <strong>${nomeLead}</strong></p>
                            <p>CPF/CNPJ: <strong>${cpfCnpj}</strong></p>
                            <p>Endereço: <strong>${enderecoCompleto}</strong></p>
                            <p>Condição de Pagamento: <strong>${condicaoPagamento}</strong></p>
                            <p>Meio de Pagamento: <strong>${meioPagamento}</strong></p>
                        </div>
                    </div>
                    
                    <table>
                        <thead>
                            <tr>
                                <th class="center">Código</th>
                                <th>Produto</th>
                                <th class="center">Qtd.</th>
                                <th class="right">Valor Unit.</th>
                                <th class="right">Subtotal</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${linhasTabelaHTML}
                        </tbody>
                    </table>
                    
                    <div class="total-box">
                        Total Final: <strong>R$ ${totalFormatado}</strong>
                    </div>
                </div>

                <div class="no-print acoes-container">
                    <button id="btn-baixar-pdf" class="btn-acao btn-baixar">📥 Baixar Pedido</button>
                    <button id="btn-imprimir-pedido" class="btn-acao btn-imprimir">🖨️ Imprimir Pedido</button>
                </div>
            </body>
            </html>
        `);
        doc.close();

        // 4. BIND DOS DOIS BOTÕES
        setTimeout(function() {
            const btnImprimir = doc.getElementById('btn-imprimir-pedido');
            if (btnImprimir) {
                btnImprimir.addEventListener('click', () => janelaPdf.print());
            }

            const btnBaixar = doc.getElementById('btn-baixar-pdf');
            if (btnBaixar) {
                btnBaixar.addEventListener('click', function() {
                    if (typeof window.jspdf === 'undefined' && typeof jspdf === 'undefined') {
                        janelaPdf.print();
                        return;
                    }

                    const { jsPDF } = window.jspdf || jspdf;
                    const pdf = new jsPDF('p', 'mm', 'a4');
                    let y = 15;

                    // --- INÍCIO: Inserir a Logo no arquivo PDF baixado ---
                    const imgLogo = doc.getElementById('logoEmpresa');
                    if (imgLogo && imgLogo.complete && imgLogo.naturalWidth > 0) {
                        try {
                            const larguraLogoPdf = 50; // Largura da logo em milímetros no arquivo
                            const proporcao = imgLogo.naturalHeight / imgLogo.naturalWidth;
                            const alturaLogoPdf = larguraLogoPdf * proporcao;
                            
                            // Centraliza a logo na folha A4 (210mm de largura total)
                            const eixoX = (210 - larguraLogoPdf) / 2;
                            
                            // Desenha a imagem (Elemento, Formato, X, Y, Largura, Altura)
                            pdf.addImage(imgLogo, 'PNG', eixoX, y, larguraLogoPdf, alturaLogoPdf);
                            
                            // Desce o conteúdo principal para baixo da logo
                            y += alturaLogoPdf + 10; 
                        } catch (erro) {
                            console.warn("Aviso ao desenhar logo no PDF: ", erro);
                        }
                    }
                    // --- FIM: Inserir a Logo no arquivo PDF baixado ---

                    // Título e Cabeçalho Vetorial
                    pdf.setFont('helvetica', 'bold');
                    pdf.setFontSize(18);
                    pdf.setTextColor(23, 54, 71);
                    pdf.text('Resumo do Pedido', 14, y);
                    y += 8;

                    pdf.setLineWidth(0.5);
                    pdf.setDrawColor(23, 54, 71);
                    pdf.line(14, y, 196, y);
                    y += 8;

                    pdf.setFontSize(10);
                    pdf.setFont('helvetica', 'normal');
                    pdf.setTextColor(68, 68, 68);

                    pdf.text(`Cliente: ${nomeLead}`, 14, y); y += 6;
                    pdf.text(`CPF/CNPJ: ${cpfCnpj}`, 14, y); y += 6;
                    pdf.text(`Endereço: ${enderecoCompleto}`, 14, y); y += 6;
                    pdf.text(`Condição de Pagamento: ${condicaoPagamento}`, 14, y); y += 6;
                    pdf.text(`Meio de Pagamento: ${meioPagamento}`, 14, y); y += 10;

                    pdf.setFillColor(244, 245, 247);
                    pdf.rect(14, y, 182, 8, 'F');
                    pdf.setFont('helvetica', 'bold');
                    pdf.setFontSize(9);
                    pdf.setTextColor(23, 54, 71);

                    pdf.text('CÓDIGO', 16, y + 5.5);
                    pdf.text('PRODUTO', 50, y + 5.5);
                    pdf.text('QTD', 130, y + 5.5);
                    pdf.text('VALOR UNIT.', 150, y + 5.5);
                    pdf.text('SUBTOTAL', 178, y + 5.5);
                    y += 8;

                    pdf.setFont('helvetica', 'normal');
                    pdf.setTextColor(51, 51, 51);

                    listaProdutosCalculados.forEach(p => {
                        // Limita a largura do nome do produto a 75mm (tamanho da coluna)
                        // Se for maior, ele transforma o nome em um Array de várias linhas
                        const linhasNomeProduto = pdf.splitTextToSize(String(p.nome), 75);
                        
                        // Calcula a altura que essa linha vai ocupar na tabela (4.5mm extra por linha quebrada)
                        const alturaDaLinha = 8 + ((linhasNomeProduto.length - 1) * 4.5);

                        // Se a nova altura estourar o final da folha A4, cria uma nova página
                        if (y + alturaDaLinha > 280) {
                            pdf.addPage();
                            y = 15;
                        }

                        // Colunas com alinhamento pelo topo (y + 5)
                        pdf.text(String(p.codigo), 16, y + 5);
                        
                        // Passamos o array gerado. O jsPDF cuida de colocar uma linha embaixo da outra
                        pdf.text(linhasNomeProduto, 50, y + 5); 
                        
                        pdf.text(String(p.quantidade), 132, y + 5);
                        pdf.text(`R$ ${p.precoFormat}`, 150, y + 5);
                        pdf.text(`R$ ${p.subtotalFormat}`, 178, y + 5);

                        // A linha divisória desce de acordo com a quantidade de texto
                        pdf.setDrawColor(221, 221, 221);
                        pdf.line(14, y + alturaDaLinha - 1, 196, y + alturaDaLinha - 1);
                        
                        // Atualiza a posição "Y" para o próximo produto
                        y += alturaDaLinha;
                    });

                    y += 5;
                    if (y > 260) { pdf.addPage(); y = 15; }

                    pdf.setFillColor(244, 245, 247);
                    pdf.rect(14, y, 182, 12, 'F');
                    pdf.setFont('helvetica', 'bold');
                    pdf.setFontSize(12);
                    pdf.setTextColor(23, 54, 71);
                    pdf.text(`Total Final: R$ ${totalFormatado}`, 192, y + 8, { align: 'right' });

                    pdf.save(nomeArquivoPDF);
                });
            }
        }, 150);
    }

    // --- 6. FUNÇÃO PRINCIPAL DE CÁLCULO E REFORMATADORA ---
    function calcularTotalKommo() {
        if (!URLPermitida()) {
            const caixaTotalExistente = document.getElementById('total-produtos-kommo-custom');
            if (caixaTotalExistente) caixaTotalExistente.remove();
            return;
        }

        formatarListasAuxiliares();

        let somaTotal = 0;
        const produtos = document.querySelectorAll('.catalog-fields__container.js-catalog-element-container');

        produtos.forEach(produto => {
            const elementoPreco = produto.querySelector('.control--select--button-inner, .catalog-fields__text--price');
            const preco = formatarEObterPreco(elementoPreco);

            const inputQuantidade = produto.querySelector('input[name="quantity"]');
            const quantidade = inputQuantidade ? (parseFloat(inputQuantidade.value) || 0) : 1;

            somaTotal += (preco * quantidade);
        });

        valorTotalAtual = somaTotal;
        atualizarCaixaDeTotal(somaTotal);
    }

    function atualizarCampoVenda(total) {
        if (!URLPermitida()) return;

        const campoVisivel = document.getElementById('lead_card_budget');
        const campoOculto = document.querySelector('input[name="lead[PRICE]"]');

        if (campoVisivel && campoVisivel.offsetParent !== null) {
            const totalFormatado = total.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            const totalCru = total.toFixed(2);

            campoVisivel.value = totalFormatado;
            if (campoOculto) campoOculto.value = totalCru;

            campoVisivel.dispatchEvent(new Event('input', { bubbles: true }));
            campoVisivel.dispatchEvent(new Event('change', { bubbles: true }));

            if (campoOculto) {
                campoOculto.dispatchEvent(new Event('input', { bubbles: true }));
                campoOculto.dispatchEvent(new Event('change', { bubbles: true }));
            }
        }
    }

    function atualizarCaixaDeTotal(total) {
        const containerDestino = document.querySelector('.card-fields__linked-block.js-linked_elements_wrapper');
        if (!containerDestino) return;

        let caixaTotal = document.getElementById('total-produtos-kommo-custom');

        if (!caixaTotal) {
            caixaTotal = document.createElement('div');
            caixaTotal.id = 'total-produtos-kommo-custom';
            caixaTotal.style.padding = '15px 20px';
            caixaTotal.style.marginTop = '15px';
            caixaTotal.style.backgroundColor = '#f4f5f7';
            caixaTotal.style.border = '1px solid #dce1e6';
            caixaTotal.style.borderRadius = '5px';
            caixaTotal.style.display = 'flex';
            caixaTotal.style.justifyContent = 'space-between';
            caixaTotal.style.alignItems = 'center';

            caixaTotal.innerHTML = `
                <div style="display: flex; align-items: center; gap: 10px;">
                    <span style="font-size: 14px; color: #333; font-weight: bold;">Soma Total:</span>
                    <span id="total-produtos-valor-texto" style="font-size: 18px; color: #173647; font-weight: bold;">R$ 0,00</span>
                </div>
                <div style="display: flex; gap: 10px;">
                    <button id="btn-gerar-pdf-kommo" style="padding: 8px 15px; background-color: #2c3e50; color: #fff; border: none; border-radius: 3px; cursor: pointer; font-weight: bold; transition: background-color 0.2s;" title="Exportar pedido em PDF">📄 Gerar Pedido</button>
                    <button id="btn-lancar-venda-kommo" style="padding: 8px 15px; background-color: #4c8bf7; color: #fff; border: none; border-radius: 3px; cursor: pointer; font-weight: bold; transition: background-color 0.2s;">Lançar Total</button>
                </div>
            `;

            containerDestino.appendChild(caixaTotal);

            const btnAtualizar = document.getElementById('btn-lancar-venda-kommo');
            btnAtualizar.onmouseover = () => { btnAtualizar.style.backgroundColor = '#3a78e5'; };
            btnAtualizar.onmouseout = () => { btnAtualizar.style.backgroundColor = '#4c8bf7'; };

            btnAtualizar.addEventListener('click', function(event) {
                event.preventDefault();
                const abaPrincipal = document.querySelector('.js-card-tab[data-id="default"]');
                if (abaPrincipal) {
                    abaPrincipal.click();
                    setTimeout(() => atualizarCampoVenda(valorTotalAtual), 500);
                } else {
                    atualizarCampoVenda(valorTotalAtual);
                }
            });

            const btnPdf = document.getElementById('btn-gerar-pdf-kommo');
            btnPdf.onmouseover = () => { btnPdf.style.backgroundColor = '#1a252f'; };
            btnPdf.onmouseout = () => { btnPdf.style.backgroundColor = '#2c3e50'; };

            btnPdf.addEventListener('click', function(event) {
                event.preventDefault();
                gerarPDFOrcamento();
            });
        }

        const spanValor = document.getElementById('total-produtos-valor-texto');
        if (spanValor) {
            spanValor.innerText = total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
        }
    }

    // --- 7. MONITORES DE ALTERAÇÃO E OBSERVER ---
    document.body.addEventListener('input', function(event) {
        if (event.target && event.target.classList.contains('js-change-quantity')) {
            calcularTotalKommo();
        }
    });

    document.body.addEventListener('click', function(event) {
        if (event.target.closest('.control--select--list--item') || event.target.closest('.control--select--button')) {
            setTimeout(calcularTotalKommo, 150);
        }
    });

    let timerRecalculo = null;
    const observador = new MutationObserver(function() {
        clearTimeout(timerRecalculo);
        timerRecalculo = setTimeout(calcularTotalKommo, 300);
    });

    observador.observe(document.body, { childList: true, subtree: true, characterData: true });
    setTimeout(calcularTotalKommo, 1000);

})();