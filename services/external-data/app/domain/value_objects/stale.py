from dataclasses import replace


def mark_stale(item):
    """Copia de la observación marcada como desactualizada."""
    return replace(item, is_stale=True)
