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

  MessageModel({
    required this.id,
    required this.nip,
    required this.type,
    required this.subjek,
    required this.keterangan,
    required this.tanggalKirim,
    this.lampiranPath,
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
    final type = pickString(json, ['type', 'jenis']).toLowerCase();
    return MessageModel(
      id: pickString(json, ['id']),
      nip: pickString(json, ['nip']),
      type: (type == 'sakit' || type == 'sick')
          ? MessageType.sakit
          : MessageType.izin,
      subjek: pickString(json, ['subject', 'subjek']),
      keterangan: pickString(json, ['description', 'keterangan']),
      tanggalKirim: parseDateTime(
              pick(json, ['created_at', 'tanggal_kirim', 'date'])) ??
          DateTime.now(),
      lampiranPath: pick(json, ['attachment_url', 'attachment', 'lampiran'])
          ?.toString(),
    );
  }
}
