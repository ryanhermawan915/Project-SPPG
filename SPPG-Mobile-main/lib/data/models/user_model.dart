import '../../core/utils/json_helper.dart';

class UserModel {
  final String nip;
  final String nama;
  final String email;
  final String noHp;
  final String jenisKelamin;
  final String mataJabatan;
  final String? fotoProfil;
  final bool isFaceRegistered;

  UserModel({
    required this.nip,
    required this.nama,
    required this.email,
    required this.noHp,
    required this.jenisKelamin,
    required this.mataJabatan,
    this.fotoProfil,
    this.isFaceRegistered = false,
  });

  UserModel copyWith({
    String? nip,
    String? nama,
    String? email,
    String? noHp,
    String? jenisKelamin,
    String? mataPelajaran,
    String? fotoProfil,
    bool? isFaceRegistered,
  }) {
    return UserModel(
      nip: nip ?? this.nip,
      nama: nama ?? this.nama,
      email: email ?? this.email,
      noHp: noHp ?? this.noHp,
      jenisKelamin: jenisKelamin ?? this.jenisKelamin,
      mataJabatan: mataPelajaran ?? this.mataJabatan,
      fotoProfil: fotoProfil ?? this.fotoProfil,
      isFaceRegistered: isFaceRegistered ?? this.isFaceRegistered,
    );
  }

  /// Dipakai saat data akun belum selesai dimuat dari API.
  factory UserModel.empty() => UserModel(
        nip: '-',
        nama: '-',
        email: '-',
        noHp: '-',
        jenisKelamin: '-',
        mataJabatan: '-',
      );

  /// Hasil GET /auth/me. Sesuaikan nama key kalau backend berbeda.
  factory UserModel.fromJson(Map<String, dynamic> json) {
    final registered = pick(json, ['is_face_registered', 'face_registered']);
    return UserModel(
      nip: pickString(json, ['nip'], fallback: '-'),
      nama: pickString(json, ['name', 'nama'], fallback: '-'),
      email: pickString(json, ['email'], fallback: '-'),
      noHp: pickString(json, ['phone', 'no_hp', 'phone_number'], fallback: '-'),
      jenisKelamin:
          pickString(json, ['gender', 'jenis_kelamin'], fallback: '-'),
      mataJabatan: pickString(
          json, ['subject', 'mata_pelajaran', 'jabatan', 'position'],
          fallback: '-'),
      fotoProfil: pick(json, ['photo_url', 'photo', 'foto_profil', 'avatar'])
          ?.toString(),
      isFaceRegistered: registered == true || registered == 1,
    );
  }
}
