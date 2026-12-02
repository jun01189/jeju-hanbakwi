// 기획안 6-4 공통 안내 띠(웹 SiteFooter). 문구는 서버(GET /note)에서 받고,
// 서버에 닿지 못해도 학습용 표시와 건강 경고는 항상 보입니다(Brand 의 기본 문구).
import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../brand.dart';
import '../models/note_home.dart';
import '../storage/note_store.dart';
import '../theme.dart';
import 'home_photos.dart';
import 'links.dart';

class NoteFooter extends StatelessWidget {
  const NoteFooter({super.key, this.notice});
  final NoteNotice? notice; // 아직 못 받았으면 null

  @override
  Widget build(BuildContext context) {
    final store = AppScope.of(context).store;
    const faint = TextStyle(fontSize: 12, color: Colors.white70, height: 1.6);
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(20, 28, 20, 28),
      color: AppColors.cellar,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(Brand.name, style: TextStyle(fontSize: 20, fontWeight: FontWeight.w700, color: Colors.white)),
          const SizedBox(height: 6),
          const Text(Brand.description, style: TextStyle(fontSize: 13, color: Colors.white70)),
          const SizedBox(height: 10),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(border: Border.all(color: AppColors.gold.withValues(alpha: 0.6))),
            child: Text(
              notice?.learning ?? Brand.learning,
              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: AppColors.gold),
            ),
          ),
          const SizedBox(height: 14),
          Text(notice?.health ?? Brand.health, style: faint.copyWith(color: Colors.white)),
          Text(notice?.adult ?? Brand.adult, style: faint),
          if (notice != null) ...[
            Text(notice!.source, style: faint),
            Text(notice!.brandUse, style: faint),
          ],
          LinkText('사진: ${bandPhoto.credit}', url: bandPhoto.source, size: 12, color: Colors.white70),
          TextButton(
            onPressed: () => store.setAdult(AdultAnswer.unknown),
            style: TextButton.styleFrom(padding: EdgeInsets.zero, foregroundColor: Colors.white70),
            child: const Text('나이 확인 다시 하기', style: TextStyle(fontSize: 12, decoration: TextDecoration.underline)),
          ),
        ],
      ),
    );
  }
}
