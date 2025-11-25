from app.schemas import TaskResponse

TASKS = [
    TaskResponse(
        id="T1",
        title="회의실 이미지 만들기",
        description="전문적이고 현대적인 회의실 이미지를 생성하세요.",
        target_criteria="전문적이고 현대적인 분위기의 회의실"
    ),
    TaskResponse(
        id="T2",
        title="카페 이미지 따뜻하게 만들기",
        description="따뜻하고 아늑한 분위기의 카페 이미지를 생성하세요.",
        target_criteria="따뜻하고 아늑한 분위기의 카페"
    ),
    TaskResponse(
        id="T3",
        title="이전 결과 활용하기",
        description="이전에 생성한 이미지를 참고하여 비슷한 스타일의 새로운 이미지를 만들어보세요.",
        target_criteria="이전 이미지와 유사한 스타일 유지"
    ),
    TaskResponse(
        id="T4",
        title="이미지 수정하기",
        description="이전에 생성한 이미지를 수정하여 다른 분위기로 변경해보세요.",
        target_criteria="이전 이미지와 다른 분위기로 변경"
    ),
    TaskResponse(
        id="T5",
        title="최종 결과 찾기",
        description="여러 번 시도한 결과 중에서 가장 만족스러운 이미지를 찾아보세요.",
        target_criteria="가장 만족스러운 최종 결과"
    ),
]

