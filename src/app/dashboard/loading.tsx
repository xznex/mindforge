export default function DashboardLoading() {
  return (
    <div className="max-w-2xl mx-auto p-8 flex flex-col gap-4">
      <div className="h-8 w-48 bg-gray-200 rounded animate-pulse" />
      <div className="h-4 w-64 bg-gray-100 rounded animate-pulse" />
      <div className="h-10 w-40 bg-gray-200 rounded-lg animate-pulse" />

      <div className="h-6 w-36 bg-gray-200 rounded animate-pulse mt-4" />
      {[1, 2, 3].map(i => (
        <div key={i} className="border border-gray-200 rounded p-3 flex flex-col gap-2">
          <div className="h-4 bg-gray-200 rounded animate-pulse w-full" />
          <div className="h-4 bg-gray-200 rounded animate-pulse w-3/4" />
          <div className="flex gap-1 mt-1">
            <div className="h-5 w-12 bg-blue-100 rounded-full animate-pulse" />
            <div className="h-5 w-16 bg-blue-100 rounded-full animate-pulse" />
          </div>
          <div className="h-3 w-24 bg-gray-100 rounded animate-pulse" />
        </div>
      ))}
    </div>
  )
}
