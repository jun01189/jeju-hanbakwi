import 'package:flutter/material.dart';

/// 디자인 토큰. 웹의 `web/src/app/globals.css` 와 같은 값입니다(docs/design.md).
/// 바탕은 깔끔한 흰색(page), 칩 · 정보 상자는 옅은 차가운 회색(sand). 아이보리 · 크림 · 리넨 같은 따뜻한 미색은 쓰지 않습니다(요청 규칙).
class AppColors {
  static const primary = Color(0xFF7B1E2C); // 버건디(와인): 주요 버튼, 선택된 칩, 강조
  static const primaryDark = Color(0xFF5C1520); // 버튼 눌림
  static const secondary = Color(0xFF2C5A54); // 제주 바다 · 이끼빛 청록: 태그, 링크
  static const gold = Color(0xFFA8844C); // 샴페인 골드: 작은 제목, 번호, 구분선
  static const basalt = Color(0xFF1F1D19); // 현무암: 사진 위 어두운 막
  static const cellar = Color(0xFF2C2A1D); // 깊은 귤잎 · 나무빛 올리브: 꽃 달력 · 아래 안내 띠
  static const olive = Color(0xFF46512C); // 올리브(귤잎 · 오름): 첫 화면 제목 · 버튼
  static const ink = Color(0xFF1C2324); // 본문 글자 (현무암 먹색)
  static const muted = Color(0xFF5F6B6A); // 보조 글자
  static const line = Color(0xFFE3E8E7); // 테두리 (흰 바탕 위 옅은 회색)
  static const page = Color(0xFFFFFFFF); // 페이지 바탕 — 깔끔한 흰색(요청). 아이보리 · 크림 · 리넨은 쓰지 않음
  static const sand = Color(0xFFF4F6F6); // 흰 바탕 안의 옅은 채움(칩 · 정보 상자) — 차가운 회색
  static const surface = Color(0xFFFFFFFF); // 카드 바탕
}

class AppRadius {
  static const double card = 14;
  static const double pill = 999;
}

ThemeData buildTheme() {
  final scheme = ColorScheme.fromSeed(
    seedColor: AppColors.primary,
    brightness: Brightness.light,
  ).copyWith(
    primary: AppColors.primary,
    secondary: AppColors.secondary,
    surface: AppColors.surface,
    onSurface: AppColors.ink,
    outline: AppColors.line,
  );
  const pill = StadiumBorder();
  return ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    scaffoldBackgroundColor: AppColors.page,
    // 글꼴은 앱에 함께 넣은 Pretendard 를 씁니다. (pubspec.yaml 의 fonts)
    fontFamily: 'Pretendard',
    // textTheme 은 따로 주지 않습니다. Typography.xxx 를 넣으면 Roboto 가 fontFamily 를 덮어써 한글 너비가 틀어집니다.
    appBarTheme: const AppBarTheme(
      backgroundColor: AppColors.page,
      foregroundColor: AppColors.ink,
      elevation: 0,
      scrolledUnderElevation: 0,
    ),
    cardTheme: CardThemeData(
      color: AppColors.surface,
      elevation: 0,
      margin: EdgeInsets.zero,
      clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppRadius.card),
        side: const BorderSide(color: AppColors.line),
      ),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: ButtonStyle(
        shape: const WidgetStatePropertyAll(pill),
        backgroundColor: WidgetStateProperty.resolveWith((s) {
          if (s.contains(WidgetState.disabled)) return AppColors.primary.withValues(alpha: 0.4);
          return s.contains(WidgetState.pressed) ? AppColors.primaryDark : AppColors.primary;
        }),
        foregroundColor: const WidgetStatePropertyAll(Colors.white),
        padding: const WidgetStatePropertyAll(EdgeInsets.symmetric(horizontal: 20, vertical: 14)),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: ButtonStyle(
        shape: const WidgetStatePropertyAll(pill),
        side: const WidgetStatePropertyAll(BorderSide(color: AppColors.line)),
        foregroundColor: const WidgetStatePropertyAll(AppColors.ink),
        padding: const WidgetStatePropertyAll(EdgeInsets.symmetric(horizontal: 16, vertical: 12)),
      ),
    ),
    chipTheme: ChipThemeData(
      shape: const StadiumBorder(side: BorderSide(color: AppColors.line)),
      backgroundColor: AppColors.surface,
      selectedColor: AppColors.primary,
      // 칩 글자 스타일에는 글꼴과 크기를 꼭 함께 적습니다(색만 적으면 웹 실행에서 한글이 잘려 보임).
      labelStyle: const TextStyle(fontFamily: 'Pretendard', fontSize: 14, color: AppColors.ink),
      secondaryLabelStyle: const TextStyle(fontFamily: 'Pretendard', fontSize: 14, color: Colors.white),
      checkmarkColor: Colors.white,
      showCheckmark: false,
    ),
    sliderTheme: const SliderThemeData(
      activeTrackColor: AppColors.primary,
      inactiveTrackColor: AppColors.line,
      thumbColor: AppColors.primary,
      trackHeight: 3,
    ),
    navigationBarTheme: NavigationBarThemeData(
      backgroundColor: AppColors.surface,
      indicatorColor: AppColors.primary.withValues(alpha: 0.12),
    ),
    tabBarTheme: const TabBarThemeData(
      labelColor: AppColors.ink,
      unselectedLabelColor: AppColors.muted,
      indicatorColor: AppColors.primary,
    ),
  );
}

/// 칩 글자색. 선택되면 흰 글자(버건디 바탕), 아니면 먹색.
TextStyle chipLabel(bool selected) =>
    TextStyle(fontFamily: 'Pretendard', fontSize: 14, color: selected ? Colors.white : AppColors.ink);
