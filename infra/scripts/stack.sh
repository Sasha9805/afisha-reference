# For the other scripts: what is running now. `app` writes it (app/deploy.tf), so this works on any machine
export AWS_REGION="${AWS_REGION:-eu-central-1}"

if ! stack=$(aws ssm get-parameter --name /afisha/deploy --query Parameter.Value --output text); then
  echo 'nobody says what is running. ParameterNotFound: the stack is down, `make up`' >&2
  exit 3
fi

# setting <name>
setting() {
  node -e '
    const value = JSON.parse(process.argv[1])[process.argv[2]];
    if (value === undefined) throw new Error(`no ${process.argv[2]} in /afisha/deploy: make up`);
    console.log(typeof value === "string" ? value : JSON.stringify(value));
  ' "$stack" "$1"
}
