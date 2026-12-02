// 여러 화면이 함께 쓰는 작은 조각들: 화면 머리말, 구역 제목, 안내 상자, 표, 칩 줄.
import 'package:flutter/material.dart';

import '../format.dart';
import '../theme.dart';

/// 화면 맨 위 제목과 소개 한 줄(웹 각 page.tsx 의 h1 + p).
class PageIntro extends StatelessWidget {
  const PageIntro({super.key, required this.title, required this.body});
  final String title;
  final String body;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(title, style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w700)),
        const SizedBox(height: 6),
        Text(body, style: const TextStyle(color: AppColors.muted, height: 1.5)),
      ],
    );
  }
}

/// 구역 제목. [eyebrow] 는 위에 붙는 작은 금색 영문(예: Flower Calendar).
class SectionTitle extends StatelessWidget {
  const SectionTitle(this.title, {super.key, this.eyebrow, this.size = 20});
  final String title;
  final String? eyebrow;
  final double size;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (eyebrow != null) Eyebrow(eyebrow!),
        Text(title, style: TextStyle(fontSize: size, fontWeight: FontWeight.w700)),
      ],
    );
  }
}

/// 넓게 띄운 금색 대문자 글자(웹의 tracking-[0.35em] text-gold).
class Eyebrow extends StatelessWidget {
  const Eyebrow(this.text, {super.key, this.color = AppColors.gold});
  final String text;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Text(
        text.toUpperCase(),
        style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, letterSpacing: 3, color: color),
      ),
    );
  }
}

/// 아이콘과 함께 쓰는 안내 상자(흰 바탕). [outlined] 면 버건디 테두리로 더 눈에 띄게.
class InfoBox extends StatelessWidget {
  const InfoBox({super.key, required this.text, this.icon = Icons.info_outline, this.iconColor = AppColors.primary, this.outlined = false});
  final String text;
  final IconData icon;
  final Color iconColor;
  final bool outlined;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(AppRadius.card),
        border: outlined ? Border.all(color: AppColors.primary) : null,
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 18, color: iconColor),
          const SizedBox(width: 8),
          Expanded(child: Text(text, style: const TextStyle(fontSize: 14, height: 1.5))),
        ],
      ),
    );
  }
}

/// 흰 카드 상자(테두리 + 둥근 모서리). 테두리 색 [borderColor] 로 강조합니다.
/// [fullWidth] 가 false 면 내용 크기만큼만 차지합니다(한 줄에 여러 개 놓을 때).
class NoteCard extends StatelessWidget {
  const NoteCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(16),
    this.borderColor = AppColors.line,
    this.fullWidth = true,
  });
  final Widget child;
  final EdgeInsetsGeometry padding;
  final Color borderColor;
  final bool fullWidth;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: fullWidth ? double.infinity : null,
      padding: padding,
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(AppRadius.card),
        border: Border.all(color: borderColor),
      ),
      child: child,
    );
  }
}

/// "이름표 — 값" 줄을 선으로 나눠 늘어놓은 표. 값이 null 이면 "[기업 확인 중]"을 짙은 버건디로.
class InfoRows extends StatelessWidget {
  const InfoRows({super.key, required this.rows, this.labelWidth});
  final List<(String, String?)> rows;
  final double? labelWidth; // 주면 이름표 칸 너비를 고정하고 값은 왼쪽 정렬(긴 글용)

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        for (var i = 0; i < rows.length; i++)
          Container(
            padding: const EdgeInsets.symmetric(vertical: 8),
            decoration: BoxDecoration(
              border: i == 0 ? null : const Border(top: BorderSide(color: AppColors.line)),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SizedBox(
                  width: labelWidth,
                  child: Text(rows[i].$1, style: const TextStyle(color: AppColors.muted, fontSize: 14)),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Text(
                    orPending(rows[i].$2),
                    textAlign: labelWidth == null ? TextAlign.right : TextAlign.left,
                    style: TextStyle(
                      fontSize: 14,
                      color: rows[i].$2 == null ? AppColors.primaryDark : AppColors.ink,
                    ),
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }
}

/// 작은 태그 알약(바다 안개 바탕 · 청록 글자).
class TagPill extends StatelessWidget {
  const TagPill(this.text, {super.key});
  final String text;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(color: AppColors.sand, borderRadius: BorderRadius.circular(AppRadius.pill)),
      child: Text(text, style: const TextStyle(fontSize: 12, color: AppColors.secondary)),
    );
  }
}

/// 하나만 고르는 칩 줄. 맨 앞에 "전체"(null)를 둘 수 있습니다. 웹의 chip() 버튼 줄.
class ChoiceChips extends StatelessWidget {
  const ChoiceChips({super.key, required this.values, required this.selected, required this.onSelected, this.allLabel});
  final List<String> values;
  final String? selected;
  final ValueChanged<String?> onSelected;
  final String? allLabel; // 주면 맨 앞에 "전체" 칩

  @override
  Widget build(BuildContext context) {
    Widget chip(String label, String? value) {
      final active = selected == value;
      return ChoiceChip(
        label: Text(label, style: chipLabel(active)),
        selected: active,
        onSelected: (_) => onSelected(value),
      );
    }

    return Wrap(
      spacing: 6,
      runSpacing: 6,
      children: [
        if (allLabel != null) chip(allLabel!, null),
        for (final v in values) chip(v, v),
      ],
    );
  }
}
