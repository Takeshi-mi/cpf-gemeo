// Conta os CPFs com gêmeo na marra, sem usar nada do que foi provado: monta um por um os CPFs de cada começo possível,
// de 000.000.000 a 999.999.999, e em cada um troca cada algarismo por todos os outros. Leva alguns minutos, conforme o
// número de processadores.
//
// uso: node testes/conta-na-marra.mjs [PROCESSOS]
import { availableParallelism } from 'node:os'
import { fileURLToPath } from 'node:url'
import { isMainThread, parentPort, Worker } from 'node:worker_threads'

const PARTES = 1000, POR_PARTE = 1_000_000

if (isMainThread) {
  const processos = Number(process.argv[2]) || Math.max(1, availableParallelism() - 4)
  const total = { validos: 0, comGemeo: 0, comDois: 0, comMais: 0, primeiro: 0, sexto: 0, outros: 0, penultimoZero: 0 }
  let proxima = 0
  await Promise.all(Array.from({ length: processos }, () => new Promise((resolve, reject) => {
    const ajudante = new Worker(fileURLToPath(import.meta.url))
    const segue = () => proxima < PARTES ? ajudante.postMessage(proxima++) : ajudante.terminate().then(resolve)
    ajudante.on('error', reject)
    ajudante.on('message', (parte) => { for (const nome in total) total[nome] += parte[nome]; segue() })
    segue()
  })))

  const escreve = (n, casas = 0) => n.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })
  const linha = (n, texto) => console.log(escreve(n).padStart(13), ' ' + texto)
  linha(total.validos, 'CPFs válidos')
  linha(total.comGemeo, `com pelo menos um gêmeo: ${escreve(100 * total.comGemeo / total.validos, 2)}%, ou 1 em cada ${escreve(total.validos / total.comGemeo, 2)}`)
  linha(total.comDois, 'com dois gêmeos')
  linha(total.comMais, 'com mais de dois gêmeos')
  linha(total.primeiro, 'gêmeos que trocam o primeiro algarismo')
  linha(total.sexto, 'gêmeos que trocam o sexto algarismo')
  linha(total.outros, 'gêmeos que trocam outro algarismo')
  linha(total.penultimoZero, 'com 0 no penúltimo dígito')
} else {
  const verificador = (soma) => soma % 11 < 2 ? 0 : 11 - soma % 11
  const repetido = (t) => t.every((algarismo) => algarismo === t[0])

  parentPort.on('message', (parte) => {
    const conta = { validos: 0, comGemeo: 0, comDois: 0, comMais: 0, primeiro: 0, sexto: 0, outros: 0, penultimoZero: 0 }
    const t = Array(11).fill(0)
    for (let n = parte * POR_PARTE; n < (parte + 1) * POR_PARTE; n++) {
      let resto = n
      for (let i = 8; i >= 0; i--) { t[i] = resto % 10; resto = (resto - t[i]) / 10 }
      let um = 0, dois = 0
      for (let i = 0; i < 9; i++) { um += t[i] * (10 - i); dois += t[i] * (11 - i) }
      const j = verificador(um), k = verificador(dois + 2 * j)
      t[9] = j; t[10] = k
      if (repetido(t)) continue
      conta.validos++
      if (j === 0) conta.penultimoZero++

      // Trocar só um dos dois últimos nunca serve: os nove primeiros já decidem os dois. Sobram 9 lugares, 9 trocas em cada.
      let gemeos = 0
      for (let i = 0; i < 9; i++) {
        const antigo = t[i]
        for (let novo = 0; novo < 10; novo++) {
          if (novo === antigo) continue
          if (verificador(um + (novo - antigo) * (10 - i)) !== j) continue
          if (verificador(dois + 2 * j + (novo - antigo) * (11 - i)) !== k) continue
          t[i] = novo
          if (!repetido(t)) { gemeos++; conta[i === 0 ? 'primeiro' : i === 5 ? 'sexto' : 'outros']++ }
          t[i] = antigo
        }
      }
      if (gemeos > 0) conta.comGemeo++
      if (gemeos === 2) conta.comDois++
      if (gemeos > 2) conta.comMais++
    }
    parentPort.postMessage(conta)
  })
}
