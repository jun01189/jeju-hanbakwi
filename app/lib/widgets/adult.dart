// 기획안 6-2 — 처음 열 때 "만 19세 이상입니까?"를 묻고(AdultGate),
// '아니오'면 술 정보(취향 찾기 · 맛 프로필 · 판매처)를 잠그고 제주 이야기로 안내합니다(AdultOnly).
import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../brand.dart';
import '../storage/note_store.dart';
import '../theme.dart';

/// 아직 답하지 않았으면 화면 전체를 덮는 질문 창. 답하면 사라집니다.
class AdultGate extends StatelessWidget {
  const AdultGate({super.key});

  @override
  Widget build(BuildContext context) {
    final store = AppScope.of(context).store;
    return ListenableBuilder(
      listenable: store,
      builder: (context, _) {
        if (store.adult != AdultAnswer.unknown) return const SizedBox.shrink();
        return Positioned.fill(
          child: ColoredBox(
            color: AppColors.ink.withValues(alpha: 0.6),
            child: Center(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 380),
                  child: Material(
                    color: AppColors.surface,
                    borderRadius: BorderRadius.circular(AppRadius.card),
                    child: Padding(
                      padding: const EdgeInsets.all(24),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Text(Brand.name, style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: AppColors.secondary)),
                          const SizedBox(height: 8),
                          const Text('만 19세 이상입니까?', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w700)),
                          const SizedBox(height: 8),
                          const Text(
                            '이 앱에는 전통주 정보가 있습니다. 19세 미만이면 제주 신화 · 꽃 · 오름 이야기만 볼 수 있어요.',
                            textAlign: TextAlign.center,
                            style: TextStyle(fontSize: 14, color: AppColors.muted, height: 1.5),
                          ),
                          const SizedBox(height: 16),
                          Row(
                            children: [
                              Expanded(
                                child: OutlinedButton(
                                  onPressed: () => store.setAdult(AdultAnswer.no),
                                  child: const Text('아니오'),
                                ),
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: FilledButton(
                                  onPressed: () => store.setAdult(AdultAnswer.yes),
                                  child: const Text('예, 만 19세 이상'),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 12),
                          const Text(Brand.learning, style: TextStyle(fontSize: 12, color: AppColors.muted)),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        );
      },
    );
  }
}

/// 술 정보 화면을 감쌉니다. 성인 확인에 '아니오'라고 답했으면 내용 대신 이야기 콘텐츠로 안내합니다.
class AdultOnly extends StatelessWidget {
  const AdultOnly({super.key, required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final scope = AppScope.of(context);
    return ListenableBuilder(
      listenable: scope.store,
      builder: (context, _) {
        // 답하기 전(unknown)에는 내용을 그리고, 위에 AdultGate 창이 덮습니다.
        if (scope.store.adult != AdultAnswer.no) return child;
        return Container(
          width: double.infinity,
          padding: const EdgeInsets.all(24),
          decoration: BoxDecoration(
            color: AppColors.surface,
            borderRadius: BorderRadius.circular(AppRadius.card),
            border: Border.all(color: AppColors.line),
          ),
          child: Column(
            children: [
              const Text('술 정보는 만 19세 이상만 볼 수 있어요', textAlign: TextAlign.center, style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
              const SizedBox(height: 8),
              const Text('대신 제주 신화와 꽃, 오름 이야기를 만나 보세요.', textAlign: TextAlign.center, style: TextStyle(color: AppColors.muted)),
              const SizedBox(height: 16),
              Wrap(
                alignment: WrapAlignment.center,
                spacing: 8,
                runSpacing: 8,
                children: [
                  FilledButton(onPressed: () => scope.shell.go(NoteTab.home), child: const Text('제주 꽃 달력')),
                  OutlinedButton(onPressed: () => scope.shell.go(NoteTab.brewery), child: const Text('양조장 이야기')),
                  OutlinedButton(onPressed: () => scope.shell.go(NoteTab.brewery, trip: true), child: const Text('제주 여행 코스')),
                ],
              ),
              TextButton(
                onPressed: () => scope.store.setAdult(AdultAnswer.unknown),
                child: const Text('나이 확인 다시 하기', style: TextStyle(fontSize: 12, color: AppColors.muted)),
              ),
            ],
          ),
        );
      },
    );
  }
}
