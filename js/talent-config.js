/* LAWSTAFF_FEED_v1
   The results page reads its data URL from this one value.
   Today it is the small public preview. When the read-only endpoint
   for the full candidate list is ready, change searchUrl (and params
   if that call needs different ones). Do not send af=1: that flag is
   accounting and finance and returns no legal talent.
   Read only. This file does not write or delete anything. */
window.LawStaffFeed = {
  searchUrl: "https://100xrecruiting.com/api/public/candidates/search",
  titlesUrl: "https://100xrecruiting.com/api/public/search-titles",
  params: { per: "100" },
  pageLimit: 8
};
