/** OpenD 未接続やブローカー系 API 失敗時に表示する注意バナー */
export default function BrokerConnectionBanner({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <div
      className="p-3 bg-amber-900/40 border border-amber-700 rounded-lg text-amber-200 text-sm"
      role="status"
    >
      moomoo OpenD に接続できない、または口座・建玉 API がタイムアウトしたため、表示は初期値です。OpenD
      起動後に「更新」で最新情報を取得できます。
    </div>
  );
}