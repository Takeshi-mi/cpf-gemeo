#!/usr/bin/env perl
# Roda o programa em cada caso e compara a saída, byte a byte, e o código de saída com os esperados.
# uso: perl testes/compara.pl PROGRAMA casos.txt [PROCESSOS]
use strict;
use warnings;

my ($programa, $casos, $n) = @ARGV;
die "uso: perl testes/compara.pl PROGRAMA casos.txt [PROCESSOS]\n" unless $casos;
$n ||= 4;

# Divide os casos: o processo k cuida das linhas k, k + n, k + 2n... e só fala no fim, com um resumo.
my @partes;
for my $k (0 .. $n - 1) {
  pipe(my $le, my $escreve) or die "pipe: $!";
  my $pid = fork() // die "fork: $!";
  if ($pid) { close $escreve; push @partes, $le; next }
  close $le;
  my ($linha, %tipos, @errados) = (0);
  open(my $lista, '<:raw', $casos) or die "$casos: $!";
  while (my $caso = <$lista>) {
    next if $linha++ % $n != $k;
    chomp $caso;
    my ($tipo, $argumentos, $saida, $codigo) = split /\|/, $caso;
    $tipos{$tipo}++;
    push @errados, "$tipo: " . substr($argumentos, 0, 80) unless responde_certo($argumentos, $saida, $codigo);
  }
  print $escreve "tipo|$_|$tipos{$_}\n" for keys %tipos;
  print $escreve "errado|$_\n" for @errados;
  exit 0;
}

sub responde_certo {
  my ($argumentos, $saida, $codigo) = @_;
  my @argumentos = $argumentos eq '-' ? () : map { pack 'H*', substr($_, 1) } split /,/, $argumentos;
  my $filho = open(my $tela, '-|') // die "fork: $!";
  if (!$filho) { exec { $programa } $programa, @argumentos or exit 99 }
  binmode $tela;
  my $texto = do { local $/; <$tela> } // '';
  close $tela;
  return unpack('H*', $texto) eq $saida && $? == $codigo << 8;
}

my ($total, %tipos, @errados) = (0);
for my $parte (@partes) {
  while (<$parte>) {
    chomp;
    my ($que, $tipo, $quantos) = split /\|/;
    if ($que eq 'errado') { push @errados, $tipo } else { $tipos{$tipo} += $quantos; $total += $quantos }
  }
}
wait() for @partes;

printf "%7d  %s\n", $tipos{$_}, $_ for sort { $tipos{$b} <=> $tipos{$a} || $a cmp $b } keys %tipos;
print "$total casos, ", scalar(@errados), " diferenças\n";
print "  $_\n" for @errados[0 .. ($#errados < 9 ? $#errados : 9)];
exit(@errados || !$total ? 1 : 0);
