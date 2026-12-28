from urllib.request import Request, urlopen

USER_AGENT = "ProyectoAcademicoCentinela/1.0"


def download(url: str, timeout: int = 30) -> bytes:
    with urlopen(Request(url, headers={"User-Agent": USER_AGENT}), timeout=timeout) as response:
        return response.read()
