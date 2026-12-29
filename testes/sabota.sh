#!/usr/bin/env bash
# Estraga o programa, a regra ou os teoremas de propósito, uma coisa por vez. Cada versão estragada tem de compilar sem
# as provas e ser recusada com elas. Roda onde houver o rattle-run. Com JUNTAS=4 e 10 processadores leva dois minutos.
#
# uso: bash testes/sabota.sh [casos.txt]
# Com um arquivo de casos (feito por casos.mjs), mostra também quais sabotagens esses testes notariam.
# JUNTAS=N diz quantas versões testar ao mesmo tempo; LOGS=PASTA guarda o motivo de cada recusa.
#
# A lista está em sabotagens.tsv, uma por linha: nome, arquivo (* = todos os de proofs/), texto original, texto trocado.
set -uo pipefail

testes=$(readlink -f "$(dirname "$0")")
casos=${1:+$(readlink -f "$1")}
pasta=$(mktemp -d)
trap 'rm -rf "$pasta"' EXIT

sabota() {
  local nome=$1 arquivo=$2 de=$3 para=$4 copia=$pasta/$1/cpf-gemeo alvos sem com notou=-
  mkdir -p "$copia"
  cp -r "$testes"/../{src,specs,proofs} "$copia"
  if [ "$nome" != original ]; then
    if [ "$arquivo" = '*' ]; then alvos=("$copia"/proofs/*.antt); else alvos=("$copia/$arquivo"); fi
    DE=$de PARA=$para UM=$([ "$arquivo" = '*' ] || echo 1) perl -0777 -pi -e '
      $n += s/\Q$ENV{DE}\E/$ENV{PARA}/g; END { exit($ENV{UM} ? $n != 1 : !$n) }' "${alvos[@]}" \
      || { echo "$nome|texto original não encontrado em $arquivo||" > "$pasta/$nome.linha"; return; }
  fi

  # O número no nome do programa é de propósito: quem ler o próprio nome como se fosse um argumento vai errar.
  XDG_CACHE_HOME=$pasta/$nome rattle-run --unproved --build-only -o "$pasta/$nome/programa-1" "$copia" \
    > "$pasta/$nome/sem.log" 2>&1 && sem=compila || sem='não compila'
  XDG_CACHE_HOME=$pasta/$nome rattle-run --proved --build-only "$copia" > "$pasta/$nome/com.log" 2>&1
  case $? in
    0) com=aceita ;;
    1) grep -q '^error' "$pasta/$nome/com.log" && com=recusada || com='falhou' ;;
    *) com=falhou ;;   # por exemplo, falta de memória: não conta como recusa
  esac
  [ -z "${LOGS:-}" ] || cp "$pasta/$nome/com.log" "$LOGS/$nome.log"
  if [ -n "$casos" ] && [ -x "$pasta/$nome/programa-1" ]; then
    perl "$testes/compara.pl" "$pasta/$nome/programa-1" "$casos" 4 > "$pasta/$nome/testes.log" 2>&1 \
      && notou=não || notou=sim
  fi
  echo "$nome|$sem|$com|$notou" > "$pasta/$nome.linha"
  rm -rf "${pasta:?}/$nome"
}

nomes=()
while IFS=$'\t' read -r nome arquivo de para; do
  nomes+=("$nome")
  while [ "$(jobs -rp | wc -l)" -ge "${JUNTAS:-3}" ]; do wait -n; done
  sabota "$nome" "$arquivo" "$de" "$para" &
done < <(printf 'original\t-\t-\t-\n'; cat "$testes/sabotagens.tsv")
wait

linha() { printf '%-32s %-12s %-12s %s\n' "$@"; }
linha SABOTAGEM 'SEM PROVAS' 'COM PROVAS' 'TESTES NOTAM'
certas=0 notadas=0
for nome in "${nomes[@]}"; do
  IFS='|' read -r _ sem com notou < "$pasta/$nome.linha"
  linha "$nome" "$sem" "$com" "$notou"
  if [ "$nome" = original ]; then
    [ "$sem|$com" = 'compila|aceita' ] && [ "$notou" != sim ] || { echo 'O original devia passar em tudo.'; exit 1; }
  else
    [ "$sem|$com" = 'compila|recusada' ] && certas=$((certas + 1))
    [ "$notou" = sim ] && notadas=$((notadas + 1))
  fi
done
total=$((${#nomes[@]} - 1))
echo
echo "$certas de $total sabotagens compilam sem as provas e são recusadas com elas."
[ -z "$casos" ] || echo "Os testes notam $notadas."
[ "$certas" = "$total" ]
