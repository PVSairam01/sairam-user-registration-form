import { GoogleIcon, FacebookIcon } from "./Icons.jsx";

// These buttons are only for looks right now.
// Real Google/Facebook login is an advanced step you can learn later.
export default function SocialButtons() {
  return (
    <>
      <div className="divider"><span>Or continue with</span></div>
      <div className="social-row">
        <button type="button" className="social"><GoogleIcon /> Google</button>
        <button type="button" className="social"><FacebookIcon /> Facebook</button>
      </div>
    </>
  );
}
