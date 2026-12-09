function formatarCpf(digitos) {
  let valor = digitos.slice(0, 3);
  if (digitos.length > 3) valor += `.${digitos.slice(3, 6)}`;
  if (digitos.length > 6) valor += `.${digitos.slice(6, 9)}`;
  if (digitos.length > 9) valor += `-${digitos.slice(9, 11)}`;
  return valor;
}

function formatarCnpjDigitos(digitos) {
  let valor = digitos.slice(0, 2);
  if (digitos.length > 2) valor += `.${digitos.slice(2, 5)}`;
  if (digitos.length > 5) valor += `.${digitos.slice(5, 8)}`;
  if (digitos.length > 8) valor += `/${digitos.slice(8, 12)}`;
  if (digitos.length > 12) valor += `-${digitos.slice(12, 14)}`;
  return valor;
}

export function formatarCnpj(valor) {
  const digitos = String(valor ?? '').replace(/\D/g, '').slice(0, 14);
  return formatarCnpjDigitos(digitos);
}

export function formatarCpfCnpj(valor) {
  const digitos = String(valor ?? '').replace(/\D/g, '').slice(0, 14);
  return digitos.length <= 11
    ? formatarCpf(digitos)
    : formatarCnpjDigitos(digitos);
}

export function formatarTelefone(valor) {
  const digitos = String(valor ?? '').replace(/\D/g, '').slice(0, 11);
  if (digitos.length <= 2) {
    return digitos ? `(${digitos}` : '';
  }

  const ddd = `(${digitos.slice(0, 2)})`;
  const restante = digitos.slice(2);
  if (restante.length <= 4) return `${ddd} ${restante}`;

  const tamanhoPrefixo = digitos.length > 10 ? 5 : 4;
  const prefixo = restante.slice(0, tamanhoPrefixo);
  const sufixo = restante.slice(tamanhoPrefixo);
  return `${ddd} ${prefixo}${sufixo ? `-${sufixo}` : ''}`;
}

export function normalizarEmail(valor) {
  return String(valor ?? '').replace(/\s/g, '').toLowerCase().slice(0, 254);
}
