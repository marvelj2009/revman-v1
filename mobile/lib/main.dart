import 'package:flutter/material.dart';
import 'screens/collection_screen.dart';

void main() => runApp(const IoamrsFieldApp());

const kGreen = Color(0xFF4C9A2A);
const kDeep = Color(0xFF2E5E1E);

class IoamrsFieldApp extends StatelessWidget {
  const IoamrsFieldApp({super.key});
  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'IOAMRS Field',
      theme: ThemeData(colorSchemeSeed: kGreen, useMaterial3: true),
      home: const CollectionScreen(),
    );
  }
}
