const state = {
    feriadosNacionais: [], // Agora guardará o objeto completo da API {date, name}
    feriadosManuais: [],
};

// Elementos
const inputs = ['dataInicio', 'dataFim', 'cargaHoraria', 'divisor'];
const elements = {};
inputs.forEach(id => elements[id] = document.getElementById(id));

// Buscar Feriados Nacionais (BrasilAPI)
async function carregarFeriados(ano) {
    if (!ano) return;
    try {
        const response = await fetch(`https://brasilapi.com.br/api/feriados/v1/${ano}`);
        const data = await response.json();
        // Armazena o objeto completo para pegar o .name depois
        state.feriadosNacionais = data;
        console.log(`Feriados de ${ano} carregados com sucesso.`);
    } catch (e) {
        console.error("Erro ao buscar feriados", e);
    }
}

// Lógica de Cálculo Principal
function calcular() {
    // Validação básica
    if (!elements.dataInicio.value || !elements.dataFim.value) {
        alert("Por favor, selecione as datas de início e fim.");
        return;
    }

    const inicio = new Date(elements.dataInicio.value + 'T00:00:00');
    const fim = new Date(elements.dataFim.value + 'T00:00:00');
    const carga = parseFloat(elements.cargaHoraria.value) || 0; 
    const div = parseInt(elements.divisor.value);
    const baseCalculo = document.querySelector('input[name="baseCalculo"]:checked').value;

    if (fim < inicio) {
        alert("A data final não pode ser anterior à data inicial.");
        return;
    }

    let contadores = { total: 0, uteis: 0, fds: 0, feriados: 0 };
    let feriadosNoPeriodo = []; // Array para guardar os nomes que aparecerão na lista
    let dataAtual = new Date(inicio);

    // Loop pelo período selecionado
    while (dataAtual <= fim) {
        const dataStr = dataAtual.toISOString().split('T')[0];
        const diaSemana = dataAtual.getDay(); // 0 = Dom, 6 = Sáb
        
        // Verifica se a data atual consta nos feriados nacionais ou manuais
        const feriadoNacional = state.feriadosNacionais.find(f => f.date === dataStr);
        const isFeriadoManual = state.feriadosManuais.includes(dataStr);

        const isFds = (diaSemana === 0 || diaSemana === 6);

        contadores.total++;

        if (feriadoNacional || isFeriadoManual) {
            contadores.feriados++;
            
            // Define o nome que aparecerá no detalhamento
            const nomeFeriado = feriadoNacional ? feriadoNacional.name : "Feriado Municipal/Extra";
            const dataFormatada = dataStr.split('-').reverse().join('/');
            
            // Adiciona à lista de exibição apenas se ainda não estiver lá
            feriadosNoPeriodo.push(`${dataFormatada} - ${nomeFeriado}`);
        } else if (isFds) {
            contadores.fds++;
        } else {
            contadores.uteis++;
        }

        dataAtual.setDate(dataAtual.getDate() + 1);
    }

    // Atualização do painel de resumo (Números)
    document.getElementById('resTotal').innerText = contadores.total;
    document.getElementById('resUteis').innerText = contadores.uteis;
    document.getElementById('resFds').innerText = contadores.fds;
    document.getElementById('resFeriados').innerText = contadores.feriados;

    // Atualização da Lista Detalhada de Nomes
    const listaFeriadosDiv = document.getElementById('listaFeriadosEncontrados');
    if (feriadosNoPeriodo.length > 0) {
        listaFeriadosDiv.innerHTML = `
            <p>Feriados Identificados:</p>
            <ul>
                ${feriadosNoPeriodo.map(item => `<li>${item}</li>`).join('')}
            </ul>
        `;
        listaFeriadosDiv.style.display = 'block';
    } else {
        listaFeriadosDiv.style.display = 'none';
    }

    // Definição do período baseado no seletor (Úteis ou Total)
    const periodo = baseCalculo === 'uteis' ? contadores.uteis : contadores.total;
    
    // Cálculo Final
    const resultadoFinal = (carga / div) * periodo;
    document.getElementById('valorFinal').innerText = resultadoFinal.toFixed(2);
    
    // Exibe o card de resultado
    document.getElementById('resultado').classList.remove('hidden');
}

// --- EVENTOS ---

document.getElementById('btnCalcular').addEventListener('click', calcular);

elements.dataInicio.addEventListener('change', () => {
    const ano = new Date(elements.dataInicio.value).getFullYear();
    carregarFeriados(ano);
});

document.getElementById('addExtra').addEventListener('click', () => {
    const dataExtra = document.getElementById('dataExtra').value;
    if (dataExtra && !state.feriadosManuais.includes(dataExtra)) {
        state.feriadosManuais.push(dataExtra);
        renderTags();
        document.getElementById('dataExtra').value = "";
    }
});

function renderTags() {
    const lista = document.getElementById('listaExtras');
    lista.innerHTML = state.feriadosManuais.map((d, index) => `
        <li class="tag">
            ${d.split('-').reverse().join('/')}
            <button class="btn-remove" onclick="removerFeriadoManual(${index})">&times;</button>
        </li>
    `).join('');
}

window.removerFeriadoManual = function(index) {
    state.feriadosManuais.splice(index, 1);
    renderTags();
};