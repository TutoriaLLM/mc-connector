# mc-connector

## リポジトリ構成

- apps/
  - docs/
    - このリポジトリ自体のドキュメンテーション（後で考える）
  - api/
    - Node.js を使って動作
    - protocol, core の上にあるので、型定義などがフルでサポートされる
    - openAPI 対応。
    - コマンドの送受信、状態管理を行う
    - とりあえず core までできれば OK
- packages/
  - core/
    - protocol を簡単に扱えるようにしたもの
    - 直接的にこのモジュールでコマンドを定義することはなく、protocol を呼び出してコマンドを作成するようにする（きれいなコード）
    - コマンド定義に基づいて、文字列とオブジェクトの変換を行う
  - protocol/
    - すべてのコマンドの定義を行う
    - コマンド数が多いので、ファイルルートで管理する
      - src/messages/[inbound|outbound]/[commandName]/index.ts
