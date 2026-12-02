import 'package:flutter/material.dart';

import '../controllers/load_controller.dart';
import '../theme.dart';

/// 넓은 화면(태블릿 · 크롬)에서 내용이 너무 퍼지지 않게 가운데로 모아 줍니다.
class CenteredBody extends StatelessWidget {
  const CenteredBody({super.key, required this.child, this.maxWidth = 900});
  final Widget child;
  final double maxWidth;

  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: Alignment.topCenter,
      child: ConstrainedBox(constraints: BoxConstraints(maxWidth: maxWidth), child: child),
    );
  }
}

/// 상태 안내 상자(웹 Loadable 의 둥근 상자). 스크롤 화면 안에 끼워 넣을 수 있게 크기를 내용에 맞춥니다.
class StateBox extends StatelessWidget {
  const StateBox({super.key, required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(AppRadius.card),
        border: Border.all(color: AppColors.line),
      ),
      child: child,
    );
  }
}

/// 불러오는 중.
class LoadingView extends StatelessWidget {
  const LoadingView({super.key});

  @override
  Widget build(BuildContext context) {
    return const StateBox(
      child: Column(
        children: [
          SizedBox(width: 28, height: 28, child: CircularProgressIndicator(strokeWidth: 3)),
          SizedBox(height: 12),
          Text('불러오는 중…', style: TextStyle(color: AppColors.muted)),
        ],
      ),
    );
  }
}

/// 불러오기 실패. 서버가 꺼져 있어도 앱이 죽지 않고 이 안내와 "다시 시도" 버튼을 보여 줍니다.
class ErrorView extends StatelessWidget {
  const ErrorView({super.key, required this.message, this.onRetry});
  final String message;
  final VoidCallback? onRetry;

  @override
  Widget build(BuildContext context) {
    return StateBox(
      child: Column(
        children: [
          const Icon(Icons.cloud_off, size: 40, color: AppColors.muted),
          const SizedBox(height: 8),
          Text(message, textAlign: TextAlign.center, style: const TextStyle(color: AppColors.primaryDark)),
          if (onRetry != null) ...[
            const SizedBox(height: 12),
            FilledButton(onPressed: onRetry, child: const Text('다시 시도')),
          ],
        ],
      ),
    );
  }
}

/// 결과가 없을 때.
class EmptyView extends StatelessWidget {
  const EmptyView({super.key, required this.message});
  final String message;

  @override
  Widget build(BuildContext context) {
    return StateBox(
      child: Text(message, textAlign: TextAlign.center, style: const TextStyle(color: AppColors.muted)),
    );
  }
}

/// [LoadController] 의 세 상태(불러오는 중 · 오류 · 결과 없음)를 한곳에서 그립니다. 웹의 components/sool/Loadable.tsx.
/// 결과가 있을 때만 [builder] 가 불립니다.
class Loadable<T> extends StatelessWidget {
  const Loadable({super.key, required this.controller, required this.builder, this.empty = '등록된 정보가 없습니다.'});
  final LoadController<T> controller;
  final Widget Function(BuildContext context, T data) builder;
  final String empty;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: controller,
      builder: (context, _) {
        final data = controller.data;
        if (controller.loading && data == null) return const LoadingView();
        if (controller.error != null || data == null) {
          return ErrorView(message: controller.error ?? '정보를 불러오지 못했어요.', onRetry: controller.load);
        }
        if (data is List && data.isEmpty) return EmptyView(message: empty);
        return builder(context, data);
      },
    );
  }
}
