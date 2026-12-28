#!/usr/bin/env python3
"""One-time, explicitly scoped GitHub OIDC deployment setup.

No AWS keys are read, accepted, printed, or placed in GitHub. Run using an
already-authenticated administrator CLI profile, not a key pasted into chat.
Use --plan for a local, read-only policy preview; --apply creates only the
named OIDC provider if absent, and the dedicated role and inline policy.
"""
import argparse
import json
import os
import subprocess
import sys

ACCOUNT="099781182628"
REGION="ap-northeast-1"
REPO="yuxiaochao/bunny-bubble-island"
# GitHub immutable subject ties trust to both stable owner/repository IDs.
OIDC_SUBJECT="repo:yuxiaochao@37611199/bunny-bubble-island@1514418205:ref:refs/heads/main"
APP="bunny-bubble-island"
ROLE="BunnyBubbleIslandGitHubDeploy"
POLICY_NAME="DeployOnlyBunnyBubbleIsland"
PROVIDER_HOST="token.actions.githubusercontent.com"
PROVIDER=f"arn:aws:iam::{ACCOUNT}:oidc-provider/{PROVIDER_HOST}"
ROLE_ARN=f"arn:aws:iam::{ACCOUNT}:role/{ROLE}"
APP_ARN=f"arn:aws:amplifygen3:{REGION}:{ACCOUNT}:app/{APP}"
ENVS=[f"{APP_ARN}/environment/{e}" for e in ("preview","production")]
TRUST={"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Federated":PROVIDER},
 "Action":"sts:AssumeRoleWithWebIdentity","Condition":{"StringEquals":{
  f"{PROVIDER_HOST}:aud":"sts.amazonaws.com",
  f"{PROVIDER_HOST}:sub":OIDC_SUBJECT}}}]}
DEPLOY_POLICY={"Version":"2012-10-17","Statement":[
 {"Sid":"ReadOnlyGameApp","Effect":"Allow","Action":["amplifygen3:GetApp","amplifygen3:ListEnvironments","amplifygen3:ListDeploymentsForApp"],"Resource":APP_ARN},
 {"Sid":"DeployOnlyGameEnvironments","Effect":"Allow","Action":["amplifygen3:GetEnvironment","amplifygen3:CreateDeployment","amplifygen3:ListDeploymentsForEnvironment"],"Resource":ENVS},
 {"Sid":"WatchOnlyGameDeployments","Effect":"Allow","Action":"amplifygen3:GetDeployment","Resource":[e+"/deployment/*" for e in ENVS]},
 {"Sid":"SourceUploadRequiresUnscopedResource","Effect":"Allow","Action":["amplifygen3:CreateSourceUpload","amplifygen3:GetSourceUpload"],"Resource":"*","Condition":{"StringEquals":{"aws:RequestedRegion":REGION}}}
]}
class AwsError(RuntimeError):
    def __init__(self,service,operation,stderr):
        self.stderr=stderr
        super().__init__(f"{service} {operation} failed: {stderr.strip()}")
    @property
    def missing(self):
        return "NoSuchEntity" in self.stderr

def canonical(value):
    # IAM may normalize list order and serialize decoded documents.
    if isinstance(value,dict):
        return {k:canonical(v) for k,v in sorted(value.items())}
    if isinstance(value,list):
        return sorted((canonical(v) for v in value),key=lambda x:json.dumps(x,sort_keys=True))
    return value

def aws(profile,*args):
    # Respect the explicit existing profile. Never read credentials or expose
    # credentials as CLI arguments. Remove injected AWS environment credentials.
    env=os.environ.copy()
    for name in ("AWS_ACCESS_KEY_ID","AWS_SECRET_ACCESS_KEY","AWS_SESSION_TOKEN","AWS_SECURITY_TOKEN","AWS_PROFILE","AWS_DEFAULT_PROFILE"):
        env.pop(name,None)
    env["AWS_PAGER"]=""
    cmd=["aws","--profile",profile,"--region",REGION,"--output","json",*args]
    r=subprocess.run(cmd,env=env,capture_output=True,text=True)
    if r.returncode:
        raise AwsError(args[0],args[1],r.stderr)
    return json.loads(r.stdout) if r.stdout.strip() else {}

def optional(profile,*args):
    try:
        return aws(profile,*args)
    except AwsError as exc:
        if exc.missing:return None
        raise

def apply(profile):
    identity=aws(profile,"sts","get-caller-identity")
    if identity.get("Account")!=ACCOUNT:
        raise RuntimeError("Wrong AWS account; stopped without creating anything.")
    # Prefer an authorized IAM Identity Center or administrator role; do not
    # use a root access key. The human can sign in with an admin role once.
    if str(identity.get("Arn","")).endswith(":root"):
        raise RuntimeError("Root principal detected. Use an existing authenticated IAM administrator/SSO role instead.")
    aws(profile,"amplifygen3","app","get","--app",APP)
    print("Verified account and existing Amplify app; no new app created.")
    # Before creating anything, inspect whether the dedicated role exists.
    role=optional(profile,"iam","get-role","--role-name",ROLE)
    if role:
        if canonical(role["Role"]["AssumeRolePolicyDocument"])!=canonical(TRUST):
            raise RuntimeError("Existing role has a different trust policy. Stopped, never overwrite an unrelated role.")
        if role["Role"].get("MaxSessionDuration")!=3600:
            raise RuntimeError("Existing role has unexpected session lifetime; stopped.")
        managed=aws(profile,"iam","list-attached-role-policies","--role-name",ROLE)["AttachedPolicies"]
        inline=aws(profile,"iam","list-role-policies","--role-name",ROLE)["PolicyNames"]
        if managed or any(n!=POLICY_NAME for n in inline):
            raise RuntimeError("Existing role has unrelated permissions; stopped.")
        if POLICY_NAME in inline:
            current=aws(profile,"iam","get-role-policy","--role-name",ROLE,"--policy-name",POLICY_NAME)["PolicyDocument"]
            if canonical(current)!=canonical(DEPLOY_POLICY):
                raise RuntimeError("Existing inline policy differs; stopped.")
    provider=optional(profile,"iam","get-open-id-connect-provider","--open-id-connect-provider-arn",PROVIDER)
    if provider:
        if "sts.amazonaws.com" not in provider.get("ClientIDList",[]):
            raise RuntimeError("The existing shared GitHub OIDC provider lacks the required audience; inspect it before changing it.")
        print("Reusing the existing GitHub OIDC provider without changing it.")
    else:
        aws(profile,"iam","create-open-id-connect-provider","--url","https://"+PROVIDER_HOST,"--client-id-list","sts.amazonaws.com")
        print("Created GitHub OIDC provider.")
    if not role:
        aws(profile,"iam","create-role","--role-name",ROLE,"--assume-role-policy-document",json.dumps(TRUST),"--max-session-duration","3600",
            "--description","Bunny Bubble Island deployment from yuxiaochao/bunny-bubble-island main only")
        print("Created dedicated role with a single-repository and single-branch trust.")
    aws(profile,"iam","put-role-policy","--role-name",ROLE,"--policy-name",POLICY_NAME,"--policy-document",json.dumps(DEPLOY_POLICY))
    final_role=aws(profile,"iam","get-role","--role-name",ROLE)["Role"]
    final_policy=aws(profile,"iam","get-role-policy","--role-name",ROLE,"--policy-name",POLICY_NAME)["PolicyDocument"]
    if final_role["Arn"]!=ROLE_ARN or canonical(final_role["AssumeRolePolicyDocument"])!=canonical(TRUST) or canonical(final_policy)!=canonical(DEPLOY_POLICY):
        raise RuntimeError("Final verification did not match the intended role and policy.")
    print("Verified role and limited deployment policy:",ROLE_ARN)
    print("Next: run the GitHub 'Deploy Bunny Bubble Island' workflow with target=preview.")
    print("Only after preview succeeds, run target=production and enable AMPLIFY_AUTO_DEPLOY.")

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    mode=parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--plan",action="store_true")
    mode.add_argument("--apply",action="store_true")
    parser.add_argument("--profile",help="Existing authenticated AWS IAM/SSO administrator CLI profile.")
    args=parser.parse_args()
    if args.plan:
        print(json.dumps({"role":ROLE_ARN,"trust":TRUST,"policy":DEPLOY_POLICY},indent=2))
        return
    if not args.profile:
        parser.error("--apply requires --profile for an existing authenticated administrator")
    try:apply(args.profile)
    except (AwsError,RuntimeError,FileNotFoundError,KeyError) as exc:
        print(str(exc),file=sys.stderr);sys.exit(1)
if __name__=="__main__":main()
