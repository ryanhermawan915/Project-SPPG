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

  /// Hasil GET /auth/me atau objek "user" dari login.
  /// Backend menaruh data pegawai di dalam "employee_profile".
  factory UserModel.fromJson(Map<String, dynamic> json) {
    final profile = json['employee_profile'] is Map<String, dynamic>
        ? json['employee_profile'] as Map<String, dynamic>
        : const <String, dynamic>{};
    final data = <String, dynamic>{...json, ...profile};

    final registered = pick(data, ['is_face_registered', 'face_registered']);
    return UserModel(
      nip: pickString(data, ['nip', 'employee_number'], fallback: '-'),
      nama: pickString(data, ['name', 'nama'], fallback: '-'),
      email: pickString(data, ['email'], fallback: '-'),
      noHp: pickString(data, ['phone', 'no_hp', 'phone_number'], fallback: '-'),
      jenisKelamin:
          pickString(data, ['gender', 'jenis_kelamin'], fallback: '-'),
      mataJabatan: pickString(
          data, ['subject', 'mata_pelajaran', 'jabatan', 'position'],
          fallback: '-'),
      fotoProfil: pick(data, ['photo_url', 'photo', 'foto_profil', 'avatar'])
          ?.toString(),
      isFaceRegistered: registered == true || registered == 1,
    );
  }
}
