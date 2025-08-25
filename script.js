'use strict';

/***** TABELA DE PUXADAS (exemplo, coloque seus dados reais) *****/
let tabela = {
  "0":  [10, 20, 30], "1":  [17, 7], "2":  [2, 22], "3":  [3, 3], "4":  [21, 9],
  "5":  [25, 15, 35], "6":  [20, 17, 7], "7":  [7, 17, 20], "8":  [30, 0, 20],
  "9":  [9, 19], "10": [0, 20, 30], "11": [30, 0, 20], "12": [35, 15],
  "13": [20, 7], "14": [17, 7], "15": [9, 5, 35], "16": [3, 33], "17": [17, 20, 7],
  "18": [2, 22], "19": [19, 9], "20": [17, 7], "21": [2, 22], "22": [2, 22],
  "23": [0, 10], "24": [35, 15, 25], "25": [20, 22], "26": [0, 10, 30],
  "27": [17, 7, 20], "28": [7, 17, 20], "29": [7, 17, 20], "30": [0, 10, 20, 30],
  "31": [9, 19], "32": [0, 10, 20, 30], "33": [3, 33], "34": [7, 20],
  "35": [3, 33, 15], "36": [20, 30]
};

/***** RODA EUROPEIA *****/
const RODA_EU = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23,
  10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26
];

/***** ESTADO *****/
const STORAGE_KEY = "historicoRoleta";
let historico = [];
let janela = 6;

/***** ELEMENTOS UI *****/
let $numero, $janela, $btnAdd, $btnUndo, $btnClear, $btnTabela, $historico, $resultado;
let $modalTabela, $tabelaConteudo, $btnCloseTabela;

/***** FUNÇÕES AUXILIARES *****/
function carregarHistorico() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; } catch { return []; }
}
function salvarHistorico() { localStorage.setItem(STORAGE_KEY, JSON.stringify(historico)); }

function bairroDaRoda(numero, range = 3) {
  const len = RODA_EU.length;
  const idx = RODA_EU.indexOf(numero);
  if (idx === -1) return [];
  return Array.from({length: range*2+1}, (_,i) => RODA_EU[(idx+i-range+len)%len]);
}

function corNumero(n) {
  const vermelhos = [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
  const pretos   = [2,4,6,8,10,11,13,15,17,20,22,24,26,28,29,31,33,35];
  if (n===0) return "bg-green-600 text-white";
  if (vermelhos.includes(n)) return "bg-red-600 text-white";
  if (pretos.includes(n)) return "bg-gray-800 text-white";
  return "bg-gray-700 text-white";
}

/***** AÇÕES *****/
function adicionarNumero() {
  const v = parseInt(($numero.value||"").trim(),10);
  if (Number.isNaN(v) || v<0 || v>36){ alert("Digite um número válido (0-36)"); return; }
  historico.push(v);
  if (historico.length>30) historico.shift();
  $numero.value = "";
  salvarHistorico();
  renderTudo();
}

function desfazer(){ if(historico.length>0){ historico.pop(); salvarHistorico(); renderTudo(); } }
function limpar(){ historico=[]; salvarHistorico(); renderTudo(); }

function analisarTendencias(){
  const ultimos = historico.slice(-janela);
  if(ultimos.length<2) return {tendencias:[], explicacoes:{}, ultimos};
  const candidatos=[], explicacoes={};
  for(const num of ultimos){
    const puxados = tabela[String(num)]||[];
    for(const cand of puxados){
      const bairroCand = new Set(bairroDaRoda(cand,3));
      if(!ultimos.some(u=>bairroCand.has(u))){
        candidatos.push(cand);
        if(!explicacoes[cand]) explicacoes[cand]=new Set();
        explicacoes[cand].add(num);
      }
    }
  }
  const cont = new Map();
  for(const c of candidatos) cont.set(c,(cont.get(c)||0)+1);
  const tendencias = [...cont.entries()].sort((a,b)=>b[1]-a[1]||a[0]-b[0]);
  return {tendencias, explicacoes, ultimos};
}

/***** RENDER HISTÓRICO *****/
function renderHistorico() {
  $historico.innerHTML = "";
  if (historico.length === 0) { 
    $historico.innerHTML = `<span class="text-gray-400 text-sm">Vazio</span>`; 
    return; 
  }

  const maxPorLinha = 15;
  const linhas = [];
  const reversed = [...historico].reverse();

  for (let i = 0; i < reversed.length; i += maxPorLinha) {
    linhas.push(reversed.slice(i, i + maxPorLinha));
  }

  for (const linha of linhas) {
    const divLinha = document.createElement("div");
    divLinha.className = "flex gap-2 mb-2";

    for (const n of linha) {
      const tag = document.createElement("span");
      tag.className = `px-3 py-1 rounded-full border border-gray-700 text-sm ${corNumero(n)}`;
      tag.textContent = n;
      divLinha.appendChild(tag);
    }

    $historico.appendChild(divLinha);
  }
}

/***** RENDER RESULTADO *****/
function renderResultado(){
  const {tendencias, explicacoes, ultimos} = analisarTendencias();
  $resultado.innerHTML="";
  if(ultimos.length<2){ $resultado.innerHTML=`<p class="text-yellow-400 text-sm">Insira mais números para iniciar a análise.</p>`; return; }
  if(tendencias.length===0){ $resultado.innerHTML=`<p class="text-red-400">Nenhuma tendência no momento. Aguarde mais sorteios.</p>`; return; }

  for(const [numero, forca] of tendencias){
    const puxadores = explicacoes[numero]? [...explicacoes[numero]].sort((a,b)=>a-b) : [];
    const card = document.createElement("div");
    card.className="bg-gray-900 border border-gray-800 rounded-xl p-3";
    card.innerHTML=`<div class="flex items-center justify-between">
      <div class="text-base"><span class="font-semibold">Número ${numero}</span> <span class="text-xs text-gray-400 ml-2">força: ${forca}</span></div>
      <div class="text-xs text-gray-300">puxado por: ${puxadores.join(", ")}</div>
    </div>`;
    $resultado.appendChild(card);
  }

  const top = tendencias.slice(0,3).map(([n])=>n);
  const badge = document.createElement("div");
  badge.className="mt-3 text-sm";
  badge.innerHTML=`<span class="px-2 py-1 rounded-lg bg-green-600/20 border border-green-600/40">Top 3: <b>${top.join(", ")}</b></span>`;
  $resultado.appendChild(badge);
}

/***** RENDER TUDO *****/
function renderTudo(){ renderHistorico(); renderResultado(); }

/***** INIT *****/
document.addEventListener("DOMContentLoaded",()=>{
  historico = carregarHistorico();

  $numero        = document.getElementById("numero");
  $janela        = document.getElementById("janela");
  $btnAdd        = document.getElementById("btnAdd");
  $btnUndo       = document.getElementById("btnUndo");
  $btnClear      = document.getElementById("btnClear");
  $btnTabela     = document.getElementById("btnTabela");
  $historico     = document.getElementById("historico");
  $resultado     = document.getElementById("resultado");
  $modalTabela   = document.getElementById("modalTabela");
  $tabelaConteudo= document.getElementById("tabelaConteudo");
  $btnCloseTabela= document.getElementById("btnCloseTabela");

  $btnAdd.addEventListener("click",adicionarNumero);
  $btnUndo.addEventListener("click",desfazer);
  $btnClear.addEventListener("click",limpar);
  $janela.addEventListener("change",()=>{ janela=parseInt($janela.value,10)||6; renderTudo(); });
  $numero.addEventListener("keydown",(e)=>{ if(e.key==="Enter") adicionarNumero(); });

  $btnTabela.addEventListener("click",()=>{
    $tabelaConteudo.textContent = JSON.stringify(tabela,null,2);
    $modalTabela.classList.remove("hidden");
  });
  $btnCloseTabela.addEventListener("click",()=>{ $modalTabela.classList.add("hidden"); });

  renderTudo();
});
