from ultralytics import YOLO

# Load the pre-trained AI model
model = YOLO("yolo26n.pt")

# Give the AI your image
results = model("images/bottle.jpg")

# Show what the AI detected
for result in results:
    for box in result.boxes:
        class_id = int(box.cls[0])
        name = result.names[class_id]
        confidence = float(box.conf[0])

        print("Object:", name)
        print("Confidence:", round(confidence * 100, 2), "%")