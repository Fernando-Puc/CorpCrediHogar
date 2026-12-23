import 'package:intl/intl.dart';

String formatoMxn(double monto) =>
    NumberFormat.currency(locale: 'es_MX', symbol: '\$').format(monto);