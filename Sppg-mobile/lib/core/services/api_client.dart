import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:http/http.dart' as http;
import '../constants/api_constants.dart';
import 'token_storage.dart';

/// Error dari API. [message] aman langsung ditampilkan ke pengguna.
class ApiException implements Exception {
  final String message;
  final int? statusCode;
  const ApiException(this.message, {this.statusCode});

  @override
  String toString() => message;
}

class ApiClient {
  ApiClient._();

  // Pengenalan wajah di server bisa lama saat pertama kali (memuat model)
  static const _timeout = Duration(seconds: 60);

  /// Dipanggil kalau server membalas 401 (token habis / tidak valid).
  /// Diisi di main.dart untuk kembali ke halaman login.
  static void Function()? onUnauthorized;

  static Uri _uri(String path, [Map<String, String>? query]) {
    return Uri.parse('${ApiConstants.baseUrl}${ApiConstants.prefix}$path')
        .replace(queryParameters: query);
  }

  static Future<Map<String, String>> _headers({bool json = true}) async {
    final token = await TokenStorage.read();
    return {
      'Accept': 'application/json',
      'ngrok-skip-browser-warning': 'true',
      if (json) 'Content-Type': 'application/json',
      if (token != null) 'Authorization': 'Bearer $token',
    };
  }

  static Future<dynamic> get(String path, {Map<String, String>? query}) {
    return _send(() async => http.get(_uri(path, query), headers: await _headers()));
  }

  static Future<dynamic> post(String path, {Map<String, dynamic>? body}) {
    return _send(() async => http.post(
          _uri(path),
          headers: await _headers(),
          body: jsonEncode(body ?? {}),
        ));
  }

  /// Kirim form + file (untuk check-in / check-out).
  static Future<dynamic> postMultipart(
    String path, {
    Map<String, String> fields = const {},
    required String fileField,
    required String filePath,
  }) {
    return _send(() async {
      final request = http.MultipartRequest('POST', _uri(path))
        ..headers.addAll(await _headers(json: false))
        ..fields.addAll(fields)
        ..files.add(await _multipartFile(fileField, filePath));
      final streamed = await request.send();
      return http.Response.fromStream(streamed);
    });
  }

  /// Membuat file multipart dari path foto.
  /// Di web, path foto berupa blob URL (bukan file), jadi isinya dibaca lewat HTTP.
  static Future<http.MultipartFile> _multipartFile(
      String field, String path) async {
    if (kIsWeb) {
      final blob = await http.get(Uri.parse(path));
      return http.MultipartFile.fromBytes(
        field,
        blob.bodyBytes,
        filename: 'photo.jpg',
      );
    }
    return http.MultipartFile.fromPath(field, path);
  }

  static Future<dynamic> _send(Future<http.Response> Function() request) async {
    try {
      final res = await request().timeout(_timeout);
      return _handle(res);
    } on SocketException {
      throw const ApiException(
          'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
    } on TimeoutException {
      throw const ApiException('Server terlalu lama merespons. Coba lagi.');
    } on http.ClientException {
      throw const ApiException(
          'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
    }
  }

  static dynamic _handle(http.Response res) {
    dynamic decoded;
    if (res.body.isNotEmpty) {
      try {
        decoded = jsonDecode(utf8.decode(res.bodyBytes));
      } catch (_) {
        decoded = null;
      }
    }

    if (res.statusCode >= 200 && res.statusCode < 300) {
      // Banyak backend membungkus hasil di key "data". Kalau ada, ambil isinya.
      if (decoded is Map<String, dynamic> && decoded.containsKey('data')) {
        return decoded['data'];
      }
      return decoded;
    }

    // Token tidak valid -> paksa logout (kecuali saat login itu sendiri)
    if (res.statusCode == 401 && res.request?.url.path.endsWith('/auth/login') != true) {
      onUnauthorized?.call();
    }

    throw ApiException(_errorMessage(decoded, res.statusCode),
        statusCode: res.statusCode);
  }

  static String _errorMessage(dynamic body, int status) {
    if (body is Map) {
      // Error validasi gaya Laravel: {"errors": {"nip": ["NIP wajib diisi"]}}
      final errors = body['errors'];
      if (errors is Map && errors.isNotEmpty) {
        final first = errors.values.first;
        if (first is List && first.isNotEmpty) return first.first.toString();
        return first.toString();
      }
      final msg = body['message'] ?? body['error'];
      if (msg != null) return msg.toString();
    }
    switch (status) {
      case 401:
        return 'Sesi berakhir atau NIP/password salah.';
      case 403:
        return 'Anda tidak punya akses.';
      case 404:
        return 'Data tidak ditemukan.';
      case 422:
        return 'Data yang dikirim tidak valid.';
      default:
        return status >= 500
            ? 'Terjadi kesalahan di server. Coba lagi nanti.'
            : 'Permintaan gagal (kode $status).';
    }
  }
}
