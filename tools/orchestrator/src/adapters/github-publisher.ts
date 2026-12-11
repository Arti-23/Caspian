type PublisherOptions = {
  repository: string;
  installationToken: () => Promise<string>;
  // Provided by the coordinator from its checks and approval evidence.
  isValidatedAdvance: (repository: string, sha: string) => Promise<boolean>;
  push: (repository: string, refspec: string, token: string) => Promise<void>;
};

export function createGithubPublisher(options: PublisherOptions) {
  const { repository, installationToken, isValidatedAdvance, push } = options;
  if (!/^[a-z0-9][a-z0-9-]*\/[a-z0-9_.-]+$/iu.test(repository) || /\/(?:\.|\.\.)$/u.test(repository)) {
    throw new TypeError("Expected a GitHub owner/repository");
  }

  async function execute(operation: string, sha: string): Promise<void> {
    if (operation !== "push-develop") {
      throw new Error("Operation forbidden for GitHub Publisher");
    }
    if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u.test(sha) || !await isValidatedAdvance(repository, sha)) {
      throw new Error("GitHub Publisher requires a validated develop advance");
    }
    const token = await installationToken();
    if (!token) throw new Error("GitHub Publisher installation token is unavailable");
    await push(repository, sha + ":refs/heads/develop", token);
  }

  return { execute };
}
