# cpf-gemeo

[English](#in-english)

Quase 1 em cada 6 CPFs válidos vira outro CPF válido se você trocar um dígito só. Chamei esse outro número de gêmeo, e este programa mostra qual é:

```console
$ cpf-gemeo 987.654.321-00
987.654.321-00 é um CPF válido e tem dois gêmeos:
887.654.321-00
^
987.652.321-00
      ^
```

Fiz para conhecer a [Rattle](https://github.com/anthropics/rattle), a linguagem que a Anthropic lançou em dezembro de 2026. Nela dá para escrever, junto com o programa, a prova de que ele está certo, e o compilador confere. A contagem também está provada: de 999.999.990 CPFs válidos, 165.123.966 têm gêmeo.

![987.654.321-00 e 887.654.321-00, dois CPFs válidos](imagens/cartao.png)

## O seu tem?

Olhe o penúltimo dígito, o primeiro depois do traço.

- Se não for 0, não tem.
- Se for 0 e o CPF não começar com 0 nem com 9, tem. Troque o primeiro dígito pelo vizinho de baixo ou pelo de cima: um dos dois dá outro CPF válido.
- Se for 0 e o CPF começar com 0 ou 9, pode ter ou não. Aí só fazendo a conta.

É melhor fazer isso de cabeça do que digitar o seu CPF no terminal, que guarda tudo no histórico. E não use o gêmeo para nada, porque ele pode ser o CPF de alguém.

## Por que acontece

O penúltimo dígito é 11 menos o resto de uma divisão por 11. Quando o resto é 0 ou 1, isso daria 11 ou 10, que não cabem em um dígito, e a regra manda escrever 0 nos dois casos. Olhando só o 0, não dá para saber qual era o resto.

No 123.456.789-09, por exemplo, a soma dos nove primeiros dígitos (cada um vezes um peso, de 10 a 2) é 210, e o resto é 1. Trocando o primeiro dígito de 1 para 2, a soma vai para 220 e o resto é 0. O penúltimo dígito continua 0. O último também não muda, porque na conta dele o primeiro dígito tem peso 11.

O sexto dígito é o único outro que pode mudar sozinho, e só em CPF terminado em 00.

Mesmo assim, os dígitos verificadores pegam 99,8% das trocas de um dígito. No 0,2% que sobra, o número errado passa como válido e pode ser de outra pessoa, então em Pix e cadastro vale conferir o nome também.

"Válido" aqui quer dizer que a conta fecha e que os dígitos não são todos iguais. Não quer dizer que o CPF foi emitido. O 1 em cada 6 é sobre todos os números possíveis, não sobre os CPFs que existem.

## O que está provado

O compilador confere que:

- a resposta é sempre igual à da busca completa, que experimenta os 10 dígitos em cada uma das 11 posições. A regra está escrita assim em [specs/Lib.antt](specs/Lib.antt), e o programa chega ao mesmo resultado com duas somas;
- só o 1º e o 6º dígito podem mudar sozinhos, e nenhum CPF tem mais de dois gêmeos;
- são 165.123.966 CPFs com gêmeo em 999.999.990 válidos;
- fora o que é preciso para iniciar e pedir memória, o programa só escreve a resposta na tela. Não lê nem grava arquivo e não usa a rede;
- ele não aborta, seja qual for o texto digitado, a não ser que falte memória.

O que vale para os números está em [proofs/Teoremas.antt](proofs/Teoremas.antt), e o que cada função promete, em [src/main.rt](src/main.rt).

As provas não falam de tempo nem de uso de memória, e não garantem que o programa termina. Também não garantem que a regra em `specs/Lib.antt` é mesmo a do CPF. Isso você confere lendo: o arquivo é curto e comentado em português. E a Rattle ainda é uma prévia de pesquisa, então o compilador pode ter erros.

## Como rodar

Precisa de Docker e de um processador x86-64 com AVX2. Não foi testado em Mac com chip Apple.

```sh
git clone https://github.com/Takeshi-mi/cpf-gemeo
cd cpf-gemeo
```

Sem conferir as provas (baixa 90 MB):

```sh
docker run --rm --network none -v "${PWD}:/cpf-gemeo:ro" ghcr.io/nwnuyhs/rattle@sha256:b56046068a58657786bf1b00683f114d4293eb3d2b7df4f84b05204934849b1f rattle-run --unproved --release /cpf-gemeo -- 987.654.321-00
```

Conferindo as provas antes de rodar (baixa 1,2 GB e ocupa 5,3 GB em disco):

```sh
docker run --rm --network none -v "${PWD}:/cpf-gemeo:ro" ghcr.io/nwnuyhs/rattle@sha256:311298f7b81fefd0b96c1842b34e4d186b3b70daa3c72e475b139d0c92022126 rattle-run --proved --release /cpf-gemeo -- 987.654.321-00
```

Para guardar o executável de Linux, de 117 KB, em `saida/`:

```sh
docker run --rm --network none -v "${PWD}:/cpf-gemeo:ro" -v "${PWD}/saida:/saida" ghcr.io/nwnuyhs/rattle@sha256:311298f7b81fefd0b96c1842b34e4d186b3b70daa3c72e475b139d0c92022126 rattle-run --proved --release --build-only -o /saida/cpf-gemeo /cpf-gemeo
```

Os comandos servem para bash e PowerShell. No Git Bash, ponha `MSYS_NO_PATHCONV=1` na frente do `docker`.

### Com um compilador feito por você

A imagem do Docker é [da comunidade](https://github.com/nwnuyhs/rattle-docker), não da Anthropic, e já traz conferidas as provas da biblioteca padrão. O compilador que vem nela tem este SHA-256, o mesmo que [várias pessoas obtiveram](https://github.com/anthropics/rattle/issues/13) compilando o código da Anthropic. O teste automático deste repositório confere isso.

```
f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0
```

Se preferir usar o seu, siga o [guia da Rattle](https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/README.md#building-from-source), que leva de 4 a 6 horas, e acrescente isto ao `docker run`, antes do nome da imagem:

```sh
-v "/caminho/para/rattle/rattle/build/rattle:/opt/rattle/bin/rattle:ro"
```

## Testes

Ficam em `testes/`:

- `conta-na-marra.mjs` monta o bilhão de CPFs um por um e conta de novo, sem usar as provas. O total é o mesmo. Desses, 13.388.426 têm dois gêmeos, número que foi contado mas não provado.
- `casos.mjs` e `compara.pl` comparam o programa com um validador em JavaScript em 107.293 casos, com letras, bytes soltos e CPF partido em vários argumentos. Não deu nenhuma diferença.
- `sabota.sh` estraga o programa, a regra ou as provas de 32 jeitos. Sem as provas, todas essas versões compilam. Com elas, o compilador recusa todas. Os testes comuns só percebem 16 das 22 que mexem no programa.

Para repetir, com Node e com o executável já em `saida/` (a terceira linha precisa de Linux):

```sh
node testes/conta-na-marra.mjs
node testes/casos.mjs casos.txt
perl testes/compara.pl saida/cpf-gemeo casos.txt
node testes/casos.mjs amostra.txt 50
docker run --rm --network none -v "${PWD}:/cpf-gemeo:ro" ghcr.io/nwnuyhs/rattle@sha256:311298f7b81fefd0b96c1842b34e4d186b3b70daa3c72e475b139d0c92022126 bash /cpf-gemeo/testes/sabota.sh /cpf-gemeo/amostra.txt
```

## Créditos

A falha já era conhecida. Natália Pedroza de Souza, Luerbio Faria e Paulo Eustáquio Duarte Pinto, da UERJ, explicam [neste artigo](https://doi.org/10.5540/03.2017.005.01.0463) o que se perde quando o 10 vira 0. Não achei em outro lugar a contagem dos CPFs com gêmeo. Se você conhece, abra uma issue.

Antes deste projeto, o [RattleBlocks](https://github.com/esdrasrocha/rattleblocks), de Esdras Rocha, já validava CPF e CNPJ em Rattle.

O código e as provas foram escritos pelo Claude. A leitura dos argumentos, a escrita na tela e uma das provas são adaptadas dos exemplos `echo` e `exprc` da Rattle, como está no [NOTICE](NOTICE).

Feito para a versão [3237c14](https://github.com/anthropics/rattle/commit/3237c1496bb7566637d2bacf51c67d8c984d4e56) da Rattle. Licença [Apache 2.0](LICENSE).

## In English

A CPF is the Brazilian taxpayer number: nine digits, plus two check digits that are there to catch typos. In almost 1 in 6 valid CPFs (165,123,966 out of 999,999,990) you can change one digit and get another valid CPF. It happens because the first check digit is 11 minus a remainder modulo 11, and remainders 0 and 1 are both written as 0.

Given a CPF, the program lists those other numbers. The Rattle compiler checks that the answer always matches the slow version in [specs/Lib.antt](specs/Lib.antt), which tries every digit in every position. It also checks the count above, that the program never panics, and that all it asks of the operating system, besides startup and memory, is to print the answer. Running time, memory use and termination are not proved, and you still have to read the spec to see if it states the real rule.

The Docker commands above work as they are. The image comes from the community, not from Anthropic. CI checks that its compiler has the hash [other people got from their own bootstraps](https://github.com/anthropics/rattle/issues/13). To use a compiler you built, mount it over `/opt/rattle/bin/rattle`, as in the `-v` line above.

The code and the proofs were written by Claude.
