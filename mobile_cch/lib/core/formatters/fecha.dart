const _meses = [
  'ene', 'feb', 'mar', 'abr', 'may', 'jun',
  'jul', 'ago', 'sep', 'oct', 'nov', 'dic',
];

String fechaCorta(DateTime f) => '${f.day} ${_meses[f.month - 1]}';