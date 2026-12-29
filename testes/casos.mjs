// Escreve casos de teste e a resposta certa de cada um, para comparar com o programa (compara.pl).
//
// A resposta certa vem de um validador escrito de outro jeito, pela receita comum: soma com pesos, vezes 10, resto da
// divisão por 11, e 10 vira 0. Os gêmeos são procurados na marra, trocando cada algarismo por todos os outros.
//
// uso: node testes/casos.mjs casos.txt [N]     (com N, guarda só 1 em cada N casos de cada tipo)
import { writeFileSync } from 'node:fs'

const [arquivo, umEmCada = 1] = process.argv.slice(2)
if (!arquivo) { console.error('uso: node testes/casos.mjs casos.txt [N]'); process.exit(2) }

// ---- O validador

const digito = (texto) => {
  let soma = 0
  for (let i = 0; i < texto.length; i++) soma += Number(texto[i]) * (texto.length + 1 - i)
  const resto = (soma * 10) % 11
  return resto === 10 ? 0 : resto
}
const fecha = (t) => digito(t.slice(0, 9)) === Number(t[9]) && digito(t.slice(0, 10)) === Number(t[10])
const repetido = (t) => new Set(t).size === 1
const valido = (t) => /^\d{11}$/.test(t) && !repetido(t) && fecha(t)

const gemeos = (t) => {
  const achados = []
  for (let i = 0; i < 11; i++)
    for (let d = 0; d < 10; d++) {
      const outro = t.slice(0, i) + d + t.slice(i + 1)
      if (outro !== t && valido(outro)) achados.push(outro)
    }
  return achados
}

// ---- A resposta certa: o texto e o código de saída

const mascara = (t) => t.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4')
const seta = (um, outro) => { let i = 0; while (um[i] === outro[i]) i++; return ' '.repeat(i) + '^' }
const algarismos = (bytes) => [...bytes].filter((b) => b >= 48 && b <= 57).map((b) => String.fromCharCode(b)).join('')

const resposta = (argumentos) => {
  const t = argumentos.map(algarismos).join('')
  if (t.length !== 11) return ['Digite um CPF com 11 algarismos. Exemplo: cpf-gemeo 123.456.789-09\n', 2]
  const cpf = mascara(t)
  if (repetido(t)) return [`${cpf} não é um CPF válido: todos os algarismos são iguais.\n`, 2]
  if (!fecha(t)) return [`${cpf} não é um CPF válido: os dígitos verificadores não batem.\n`, 2]
  const achados = gemeos(t)
  if (achados.length === 0) return [`${cpf} é um CPF válido e não tem gêmeo.\n`, 0]
  if (achados.length > 2) throw new Error(`${cpf} tem mais de dois gêmeos`)
  const quantos = achados.length === 1 ? 'um gêmeo' : 'dois gêmeos'
  const linhas = achados.map((outro) => `${mascara(outro)}\n${seta(cpf, mascara(outro))}\n`).join('')
  return [`${cpf} é um CPF válido e tem ${quantos}:\n${linhas}`, 0]
}

// ---- Sorteio com semente fixa (sfc32), para os casos serem sempre os mesmos

let a = 0x9E3779B9, b = 0x243F6A88, c = 0xB7E15162, d = 20261226
const sorteia32 = () => {
  const t = (a + b + d) >>> 0
  d = (d + 1) >>> 0
  a = b ^ (b >>> 9)
  b = (c + (c << 3)) >>> 0
  c = ((c << 21) | (c >>> 11)) >>> 0
  c = (c + t) >>> 0
  return t
}
for (let k = 0; k < 20; k++) sorteia32()
const ate = (n) => { const teto = Math.floor(2 ** 32 / n) * n; for (;;) { const v = sorteia32(); if (v < teto) return v % n } }
const sorteados = (n) => Array.from({ length: n }, () => ate(10)).join('')
const completa = (nove) => { const j = digito(nove); return nove + j + digito(nove + j) }
const cpf = () => completa(sorteados(9))
const cpfComZero = () => { for (;;) { const t = cpf(); if (t[9] === '0') return t } }

// ---- Os casos

const casos = [], porTipo = {}
const caso = (tipo, ...argumentos) => {
  porTipo[tipo] = (porTipo[tipo] ?? 0) + 1
  if ((porTipo[tipo] - 1) % umEmCada === 0) casos.push([tipo, argumentos.map((x) => Buffer.from(x))])
}
const vezes = (n, f) => { for (let k = 0; k < n; k++) f() }

vezes(30000, () => caso('válido com pontos e traço', mascara(cpf())))
vezes(25000, () => caso('válido com penúltimo dígito 0', mascara(cpfComZero())))
vezes(10000, () => caso('válido só com algarismos', cpf()))
vezes(10000, () => caso('11 algarismos ao acaso', sorteados(11)))
vezes(10000, () => {
  const t = cpf(), i = ate(11), outro = (Number(t[i]) + 1 + ate(9)) % 10
  caso('válido com um algarismo trocado', mascara(t.slice(0, i) + outro + t.slice(i + 1)))
})

// Entre os algarismos: vizinhos de '0' e '9' na tabela, espaços, letras, algarismos de outras escritas, bytes soltos.
const lixo = ['/', ':', ' ', '\t', '\r\n', 'a', 'Z', 'é', '１', '٣', '-', '.', ',', '\u00a0', '😀', '\u0001', '\u007f', [0x80], [0xff], [0xb0]]
  .map((x) => Buffer.from(x))
vezes(6000, () => {
  const t = ate(2) ? cpfComZero() : cpf(), partes = []
  for (const algarismo of t) {
    vezes(ate(3), () => partes.push(lixo[ate(lixo.length)]))
    partes.push(Buffer.from(algarismo))
  }
  if (ate(2)) partes.push(lixo[ate(lixo.length)])
  caso('com sujeira no meio', Buffer.concat(partes))
})
vezes(5000, () => {
  const t = ate(2) ? cpfComZero() : cpf(), partes = []
  for (let i = 0; i < 11;) { const n = ate(5); partes.push(t.slice(i, i + n)); i += n }
  if (ate(3) === 0) partes.push('')
  caso('em vários argumentos', ...partes)
})
vezes(4000, () => caso('de 0 a 30 algarismos', sorteados(ate(31))))
vezes(1500, () => caso('10 algarismos', cpf().slice(0, 10)))
vezes(1500, () => caso('12 algarismos', cpf() + ate(10)))

for (let x = 0; x < 10; x++) {
  const t = String(x).repeat(11)
  caso('repetido', t); caso('repetido', mascara(t)); caso('repetido', ...t)
}
for (let primeiro = 0; primeiro < 10; primeiro++)
  for (let sexto = 0; sexto < 10; sexto++)
    vezes(40, () => {
      for (;;) {
        const t = completa(primeiro + sorteados(4) + sexto + sorteados(3))
        if (t[9] === '0') return caso('cada par de 1º e 6º algarismo', t)
      }
    })
for (let k = 1; k < 256; k++) caso('cada byte possível', [...Buffer.from('1234567890'), k, ...Buffer.from('9')])

caso('estranho')
for (const x of ['', 'abc', '...-', '1'.repeat(100000), 'x'.repeat(120000) + '12345678909']) caso('estranho', x)
caso('estranho', '', '', '')
caso('estranho', ...Array(20000).fill(''), '123', '456', '789', '09')

// Uma linha por caso: tipo | argumentos em hexadecimal | saída em hexadecimal | código de saída
writeFileSync(arquivo, casos.map(([tipo, argumentos]) => {
  const [texto, codigo] = resposta(argumentos)
  const args = argumentos.length ? argumentos.map((x) => 'x' + x.toString('hex')).join(',') : '-'
  return [tipo, args, Buffer.from(texto).toString('hex'), codigo].join('|') + '\n'
}).join(''))
console.log(`${casos.length} casos em ${arquivo}`)
