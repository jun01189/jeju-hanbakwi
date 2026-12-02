// 5축 맛 프로필 레이더 차트(단맛 · 산미 · 향 강도 · 바디감 · 여운, 0~5). 웹의 TasteRadar.tsx.
// 값은 기업이 준 것만 씁니다. 다섯 값이 모두 오기 전에는 다각형을 그리지 않고 축과 '값 대기'만 보여 줍니다.
// 색이 아니라 글자(표)로도 같은 값을 읽을 수 있게 아래에 표를 함께 둡니다.
import 'package:flutter/material.dart';

import '../note_rules.dart';
import '../theme.dart';
import 'note_parts.dart';

const double _size = 240;
const double _center = _size / 2;
const double _radius = 80;
const int _max = 5;

class TasteRadar extends StatelessWidget {
  const TasteRadar({super.key, required this.taste});
  final Map<String, num?> taste;

  @override
  Widget build(BuildContext context) {
    final full = hasFullTaste(taste);
    return Column(
      children: [
        Semantics(
          label: full ? '맛 프로필 차트' : '맛 프로필 차트 — 기업 제공 값 대기',
          child: SizedBox(
            width: _size,
            height: _size,
            child: Stack(
              children: [
                CustomPaint(size: const Size(_size, _size), painter: _RadarPainter(full ? taste : null)),
                for (var i = 0; i < tasteAxes.length; i++) _axisLabel(i),
                if (!full)
                  Center(
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                      decoration: BoxDecoration(
                        color: AppColors.surface,
                        borderRadius: BorderRadius.circular(AppRadius.pill),
                        boxShadow: const [BoxShadow(color: Color(0x22000000), blurRadius: 4)],
                      ),
                      child: const Text(
                        '기업 제공 값 대기',
                        style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: AppColors.primaryDark),
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 8),
        InfoRows(rows: [for (final (key, label) in tasteAxes) (label, taste[key]?.toString())]),
        const SizedBox(height: 4),
        const Text('0~5 기준. 수치는 기업이 제공한 값만 씁니다.', style: TextStyle(fontSize: 12, color: AppColors.muted)),
      ],
    );
  }

  /// 축 끝보다 조금 바깥에 축 이름을 놓습니다.
  Widget _axisLabel(int i) {
    final (x, y) = radarPoint(i, tasteAxes.length, _radius + 24, _center);
    return Positioned(
      left: x - 30,
      top: y - 9,
      width: 60,
      child: Text(tasteAxes[i].$2, textAlign: TextAlign.center, style: const TextStyle(fontSize: 11, color: AppColors.muted)),
    );
  }
}

class _RadarPainter extends CustomPainter {
  _RadarPainter(this.taste);
  final Map<String, num?>? taste; // null 이면 다각형을 그리지 않음

  Path _polygon(double Function(int i) radiusOf) {
    final path = Path();
    for (var i = 0; i < tasteAxes.length; i++) {
      final (x, y) = radarPoint(i, tasteAxes.length, radiusOf(i), _center);
      i == 0 ? path.moveTo(x, y) : path.lineTo(x, y);
    }
    return path..close();
  }

  @override
  void paint(Canvas canvas, Size size) {
    final line = Paint()
      ..color = AppColors.line
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1;
    for (var level = 1; level <= _max; level++) {
      canvas.drawPath(_polygon((_) => _radius * level / _max), line);
    }
    for (var i = 0; i < tasteAxes.length; i++) {
      final (x, y) = radarPoint(i, tasteAxes.length, _radius, _center);
      canvas.drawLine(const Offset(_center, _center), Offset(x, y), line);
    }
    final values = taste;
    if (values == null) return;
    final shape = _polygon((i) => _radius * (values[tasteAxes[i].$1] ?? 0) / _max);
    canvas.drawPath(shape, Paint()..color = AppColors.primary.withValues(alpha: 0.18));
    canvas.drawPath(
      shape,
      Paint()
        ..color = AppColors.primary
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2,
    );
  }

  @override
  bool shouldRepaint(_RadarPainter oldDelegate) => oldDelegate.taste != taste;
}
