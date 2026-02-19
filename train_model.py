import pandas as pd
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
import joblib
import os

# 1. Load the data you created
df = pd.read_csv('student_data.csv')

# 2. Select the features
features = ['study_hours', 'avg_quiz_score', 'completion_rate', 'time_per_question']
X = df[features]

# 3. Scale the data (very important for K-Means!)
scaler = StandardScaler()
X_scaled = scaler.fit_transform(X)

# 4. Train the AI on 4 clusters
model = KMeans(n_clusters=4, random_state=42, n_init=10)
model.fit(X_scaled)

# 5. CREATE THE FOLDER FIRST (This is usually why files aren't found)
os.makedirs('models', exist_ok=True)

# 6. SAVE THE FILES (This creates the .pkl files you are missing)
joblib.dump(model, 'models/student_cluster_model.pkl')
joblib.dump(scaler, 'models/data_scaler.pkl')

print("✅ Success! Files created in the /models folder.")