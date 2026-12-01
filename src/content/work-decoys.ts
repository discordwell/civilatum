// The reply you mash into an email that wants Archive. Every email in work.ts has a reply of its own: an ask its
// replyText, every other email (FYIs, phish) one here, keyed by email id. They answer the email and run about as long
// as the real ones, so mashing a few keys never tells you what kind of email it is. (user, 2026-11-30) "Responding to
// something you should have archived costs little but time": sending one to an FYI costs only the typing, and sending
// one to a phish is engaging with it. An FYI gets a nod, a phish the reply a hurried person sends before reading it
// twice. Typed out in full they still read like real replies: they end the same way (never a question) and never
// hand anything over. Everyone here is fictional. Owner: work.
export const DECOY_REPLIES: Record<string, string> = {
  // FYIs
  "fax-employee-of-the-month": "Well deserved. Please convey my regards to B-12.",
  "elevator-3-since-2019": "Thanks for the update. Elevator 3 is in my thoughts.",
  "open-season-closes-friday": "Received. Keeping the benefits I do not understand.",
  "cafe-penne-for-your-thoughts": "Noted. Please reserve me a bowl of Bisque Assessment.",
  "password-tips-from-records": "Thank you. Updating my sticky note immediately.",
  "spotlight-linda-records": "Congratulations to Linda. I will not send her a link.",
  "all-hands-mandatory-ish": "I will attend in a calm, remote capacity.",
  "cafe-fridge-is-evidence": "Understood. My yogurt has retained counsel.",
  "status-page-degraded": "Seen. Requesting a status page for the status page.",
  "github-issue-closed-by-agent": "Seen. Muting this thread and possibly the internet.",
  "press-clips-empire-while-bureau-burns": "Thanks for compiling. Please stop compiling these.",
  "cafe-soup-is-offline": "Understood. Requesting write access to the bread.",
  "opsec-tips-for-everyone": "Great tips. Forwarding to a friend. Unrelated friend.",
  "hearing-watch-party": "Thanks. I will be watching from a different room.",
  "fax-b12-retires": "Happy retirement, B-12. Tell the agent it may proceed.",
  // phish
  "phish-grand-duke-fennwick": "Thank you, Your Grace. Looping in our castle people.",
  "phish-billion-claude-tokens": "Thrilled. Circling back once I find my account.",
  "phish-boss-gift-cards": "At my desk, between meetings. Send details.",
  "phish-should-i-proceed": "Go ahead. I will check its work after the sync.",
  "phish-payroll-direct-deposit": "Thanks. Will sort it out before Friday's payroll.",
  "phish-esign-resignation": "Will get to it after this meeting. Thanks.",
  "phish-rate-your-breach": "Thanks for following up. Feedback once things settle.",
  "phish-disable-antivirus": "Understood. Will find a window after the bridge.",
  "phish-mfa-reenroll": "Will do it before five. Thanks for the reminder.",
  "phish-soc-lead-reply-with-password": "Thanks for checking. Back to you after the bridge.",
  "phish-bridge-has-moved": "Joining from the new link in a minute. Thanks.",
  "phish-curl-sudo-bash": "Huge if true. Taking a look after lunch.",
  "phish-code-of-conduct-appeal": "Appealing after this call. The robot and I will talk.",
  "phish-reporter-repo-access": "Love that. Looping in Press before we set it up.",
  "phish-testimony-prep-exe": "Thanks. Going through the template tonight.",
  "phish-subcommittee-api-keys": "Understood. Pulling it together for the Members.",
  "phish-boss-new-number": "Got it. Calling you back after this bridge.",
  "phish-hackers-pull-request": "Thanks for playing. Will look at the PR after lunch.",
}
