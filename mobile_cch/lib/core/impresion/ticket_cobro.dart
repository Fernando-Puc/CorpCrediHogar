import 'package:esc_pos_utils_plus/esc_pos_utils_plus.dart';
import '../../features/cobro/cobro_args.dart';
import '../formatters/dinero.dart';

Future<List<int>> construirTicketCobro({
  required CobroArgs args,
  required String folio,
  required DateTime fecha,
}) async {
  final perfil = await CapabilityProfile.load();
  final g = Generator(PaperSize.mm58, perfil);
  var bytes = <int>[];

  final hora = '${fecha.hour.toString().padLeft(2, '0')}:${fecha.minute.toString().padLeft(2, '0')}';

  bytes += g.text(
    'COBRANZA EN CAMPO',
    styles: const PosStyles(align: PosAlign.center, bold: true, height: PosTextSize.size2, width: PosTextSize.size2),
  );
  bytes += g.text('COMPROBANTE DE PAGO', styles: const PosStyles(align: PosAlign.center));
  bytes += g.hr();
  bytes += g.text('Folio: $folio');
  bytes += g.text('Fecha: ${fecha.day}/${fecha.month}/${fecha.year} $hora');
  bytes += g.text('Cliente: ${args.cliente.nombre}');
  bytes += g.text('Credito: ${args.credito.folio}');
  bytes += g.text(args.credito.articulo);
  bytes += g.hr();

  for (final p in args.pagares) {
    bytes += g.row([
      PosColumn(text: 'Pagare ${p.numero.toString().padLeft(2, '0')}', width: 7),
      PosColumn(
        text: formatoMxn(p.monto),
        width: 5,
        styles: const PosStyles(align: PosAlign.right),
      ),
    ]);
  }

  bytes += g.hr();
  bytes += g.row([
    PosColumn(text: 'TOTAL', width: 6, styles: const PosStyles(bold: true)),
    PosColumn(
      text: formatoMxn(args.total),
      width: 6,
      styles: const PosStyles(align: PosAlign.right, bold: true),
    ),
  ]);
  bytes += g.text('Forma de pago: Efectivo');
  bytes += g.feed(3);
  bytes += g.cut();

  return bytes;
}