from typing import Any, Dict, List

from fastapi import APIRouter, HTTPException

from app.services import official_data

router = APIRouter()


@router.get("/")
async def list_datasets() -> List[Dict[str, Any]]:
    """All official state-wise datasets read from the project's ``datasets`` folder."""
    return official_data.load_all()


@router.get("/{dataset_id}")
async def get_dataset(dataset_id: str) -> Dict[str, Any]:
    for dataset in official_data.load_all():
        if dataset["id"] == dataset_id:
            return dataset
    raise HTTPException(status_code=404, detail="Unknown dataset")
