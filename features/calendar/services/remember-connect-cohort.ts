import {
  CONNECT_RETURN_COOKIE,
  parseConnectReturn,
} from "../schemas/connect-return.schema";

const CAMPUS_HOME_PATH = "/campus";
// Long enough to get through Google's screens.
const LIFETIME_SECONDS = 10 * 60;

// Notes the cohort of the page being left. Lax, so the browser still sends it
// when Google's redirect brings the member back.
export function rememberConnectCohort(pathname: string): void {
  const [, root, segment] = pathname.split("/");
  if (`/${root}` !== CAMPUS_HOME_PATH) return;
  const cohortId = parseConnectReturn(segment);
  if (!cohortId) return;

  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONNECT_RETURN_COOKIE}=${cohortId}; Path=${CAMPUS_HOME_PATH}; Max-Age=${LIFETIME_SECONDS}; SameSite=Lax${secure}`;
}
