import React from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler, // Needed for filling the area under the line
} from 'chart.js';

// Register the components we are using with Chart.js
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

// This component will take data and options as props
function LineChart({ chartData, chartOptions }) {
  return (
    <div className="chart-container">
      <Line data={chartData} options={chartOptions} />
    </div>
  );
}

export default LineChart;