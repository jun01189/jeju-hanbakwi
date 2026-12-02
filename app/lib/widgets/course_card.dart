// 여행 코스 카드 — 코스명 + 한 줄 시 + 제주어 한 마디, 정류장, 이동 동선 지도, 예상 소요 시간, 저장 · 공유.
// 정류장 사진 · 좌표는 서버가 DB 관광지에서 이어 붙여 준 것만 씁니다.
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../app_scope.dart';
import '../config.dart';
import '../models/note_trip.dart';
import '../note_rules.dart';
import '../theme.dart';
import 'links.dart';

class CourseCard extends StatelessWidget {
  const CourseCard({super.key, required this.course, this.season, this.highlight = false});
  final NoteCourse course;
  final String? season;
  final bool highlight; // 추천 1순위 · 저장한 코스는 버건디 테두리

  void _toast(BuildContext context, String message) =>
      ScaffoldMessenger.maybeOf(context)?.showSnackBar(SnackBar(content: Text(message)));

  Future<void> _share(BuildContext context) async {
    final url = courseShareUrl(Config.webUrl, course.id, season);
    try {
      await Clipboard.setData(ClipboardData(text: url));
      if (context.mounted) _toast(context, '코스 주소를 복사했어요.');
    } catch (_) {
      if (context.mounted) _toast(context, url); // 복사를 못 하는 환경이면 주소를 그대로 보여 줍니다
    }
  }

  @override
  Widget build(BuildContext context) {
    final store = AppScope.of(context).store;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(AppRadius.card),
        border: Border.all(color: highlight ? AppColors.primary : AppColors.line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('제주 IP · ${course.ip}', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: AppColors.secondary)),
          const SizedBox(height: 4),
          Text(course.title, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w700)),
          const SizedBox(height: 4),
          Text('“${course.poem}”', style: const TextStyle(fontStyle: FontStyle.italic, height: 1.5)),
          const SizedBox(height: 4),
          Text.rich(
            TextSpan(
              style: const TextStyle(fontSize: 14, color: AppColors.muted),
              children: [
                const TextSpan(text: '제주어 한 마디: '),
                TextSpan(text: course.jejuWord.label, style: const TextStyle(fontWeight: FontWeight.w700, color: AppColors.ink)),
                TextSpan(text: ' — ${course.jejuWord.text}'),
              ],
            ),
          ),
          const SizedBox(height: 14),
          for (var i = 0; i < course.stops.length; i++) _StopRow(index: i, stop: course.stops[i]),
          const SizedBox(height: 4),
          OutlinedButton.icon(
            onPressed: () => openLink(context, courseMapUrl(course)),
            icon: const Icon(Icons.route, size: 16),
            label: const Text('이동 동선을 지도에서 보기'),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              const Icon(Icons.schedule, size: 14, color: AppColors.muted),
              const SizedBox(width: 4),
              const Text('예상 소요 시간 ', style: TextStyle(fontSize: 14, color: AppColors.muted)),
              Expanded(child: Text(course.duration, style: const TextStyle(fontSize: 14))),
            ],
          ),
          const SizedBox(height: 4),
          Text.rich(
            TextSpan(
              style: const TextStyle(fontSize: 14),
              children: [
                const TextSpan(text: '연결 제품 ', style: TextStyle(color: AppColors.muted)),
                TextSpan(text: course.products),
              ],
            ),
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              OutlinedButton.icon(
                onPressed: () {
                  store.saveCourse(SavedCourse(id: course.id, title: course.title, season: season));
                  _toast(context, '이 기기에 코스를 저장했어요.');
                },
                icon: const Icon(Icons.bookmark_border, size: 16),
                label: const Text('코스 저장'),
              ),
              OutlinedButton.icon(
                onPressed: () => _share(context),
                icon: const Icon(Icons.share, size: 16),
                label: const Text('공유 주소 복사'),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

/// 정류장 한 줄: 사진(없으면 번호) · 이름 · 설명 · 사진 출처.
class _StopRow extends StatelessWidget {
  const _StopRow({required this.index, required this.stop});
  final int index;
  final CourseStop stop;

  @override
  Widget build(BuildContext context) {
    final number = Container(
      width: 80,
      height: 64,
      alignment: Alignment.center,
      decoration: BoxDecoration(color: AppColors.sand, borderRadius: BorderRadius.circular(AppRadius.card)),
      child: Text('${index + 1}', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: AppColors.primary)),
    );
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (stop.imageUrl != null)
            ClipRRect(
              borderRadius: BorderRadius.circular(AppRadius.card),
              child: Image.network(
                stop.imageUrl!,
                width: 80,
                height: 64,
                fit: BoxFit.cover,
                semanticLabel: stop.name,
                errorBuilder: (context, error, stack) => number,
              ),
            )
          else
            number,
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('${index + 1}. ${stop.name}', style: const TextStyle(fontWeight: FontWeight.w700)),
                Text(stop.note, style: const TextStyle(fontSize: 14, color: AppColors.muted)),
                if (stop.imageCredit != null)
                  Text('사진: ${stop.imageCredit}', style: const TextStyle(fontSize: 11, color: AppColors.muted)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
