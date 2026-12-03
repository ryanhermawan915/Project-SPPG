import '../../core/utils/json_helper.dart';

enum MessageType { izin, sakit }

class MessageModel {
  final String id;
  final String nip;
  final MessageType type;
  final String subjek;
  final String keterangan;
  final DateTime tanggalKirim;
  final String? lampiranPath;
  final String status; // pending | approved | rejected
  final String startDate;
  final String endDate;
  final String? catatanAdmin;

  MessageModel({
    required this.id,
    required this.nip,
    required this.type,
    required this.subjek,
    required this.keterangan,
    required this.tanggalKirim,
    this.lampiranPath,
    this.status = '',
    this.startDate = '',
    this.endDate = '',
    this.catatanAdmin,
  });

  String get typeLabel => type == MessageType.izin ? 'Izin' : 'Sakit';

  String get tanggalFormatted {
    const bulan = [
      'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
      'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
    ];
    return '${tanggalKirim.day.toString().padLeft(2, '0')} '
        '${bulan[tanggalKirim.month - 1]} ${tanggalKirim.year}';
  }

  /// Hasil GET /leave-requests, GET /leave-requests/{id}, POST /leave-requests.
  factory MessageModel.fromJson(Map<String, dynamic> json) {
    final type =
        pickString(json, ['request_type', 'type', 'jenis']).toLowerCase();

    // Backend hanya punya kolom "reason". Baris pertama dipakai sebagai subjek,
    // sisanya sebagai keterangan.
    final reason = pickString(json, ['reason', 'description', 'keterangan']);
    var subjek = pickString(json, ['subject', 'subjek']);
    var keterangan = reason;
    if (subjek.isEmpty) {
      final idx = reason.indexOf('\n');
      if (idx >= 0) {
        subjek = reason.substring(0, idx).trim();
        keterangan = reason.substring(idx + 1).trim();
      } else {
        subjek = reason;
        keterangan = '';
      }
    }

    return MessageModel(
      id: pickString(json, ['id']),
      nip: pickString(json, ['nip']),
      type: (type == 'sakit' || type == 'sick')
          ? MessageType.sakit
          : MessageType.izin,
      subjek: subjek,
      keterangan: keterangan,
      tanggalKirim: parseDateTime(
              pick(json, ['created_at', 'tanggal_kirim', 'date'])) ??
          DateTime.now(),
      lampiranPath: pick(json, ['attachment_url', 'attachment', 'lampiran'])
          ?.toString(),
      status: pickString(json, ['status']),
      startDate: pickString(json, ['start_date']),
      endDate: pickString(json, ['end_date']),
      catatanAdmin: pick(json, ['review_notes'])?.toString(),
    );
  }
}
