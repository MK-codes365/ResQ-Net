import React, { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useFurrowCursor } from './useFurrowCursor';

const SERVICES_ITEMS = [
  [
    'Satellite Sensing',
    [
      'Sentinel-2 Multi-spectral Pipeline',
      'SegFormer Flood Boundary Segmentation',
      'Xception False-Alarm Validation',
      'NDWI & MNDWI Hydrological Analysis',
      'Inundation Mask Generation',
    ],
  ],
  [
    'Aerial Reconnaissance',
    [
      'Autonomous Waypoint Trajectory Planning',
      'Thermal Night-Vision Sensing',
      'VarifocalNet Person Detection',
      'Rooftop Cluster Identification',
      'Long-Wave Infrared Sensor Fusion',
    ],
  ],
  [
    'Precision Localization',
    [
      'Pinhole Camera Inverse Ray-Casting',
      '6-DOF Extended Kalman Filtering',
      'Drone Pitch, Roll & Drift Mitigation',
      'GPS Localization within ±3.2m',
      'Spatial Aggregation & Density Clustering',
    ],
  ],
  [
    'Dynamic Routing & Triage',
    [
      'OpenStreetMap Topological Road Graph',
      'Hydrodynamic Flood Depth Impedance',
      'Vehicle Axle Clearance Pruning',
      'TOPSIS Multi-Criteria Prioritization',
      'CVRPTW Rescue Fleet Dispatch',
    ],
  ],
];

const FurrowAbout = () => {
  const [selectedItem, setSelectedItem] = useState(0);
  const { addCursorBorder, removeCursorBorder } = useFurrowCursor();

  const handleMouseEnter = useCallback(
    (curr) => {
      if (curr === selectedItem) return;
      addCursorBorder();
    },
    [selectedItem, addCursorBorder]
  );

  const handleMouseLeave = useCallback(
    (curr) => {
      if (curr === selectedItem) return;
      removeCursorBorder();
    },
    [selectedItem, removeCursorBorder]
  );

  return (
    <section className="furrow-about-section">
      <div className="furrow-container furrow-about-container">
        {/* Left Editorial Narrative */}
        <div className="furrow-about-text-wrapper">
          <h2>
            ResQ-Net is an integrated emergency decision platform offering
            satellite sensing, aerial reconnaissance, and dynamic evacuation routing.
          </h2>
          <p>
            Everybody’s got a story. And we don’t stop until we’ve uncovered
            every life cut off by the floodwaters. Built as a B.Tech Information Technology
            capstone project by Mukut Kumar, Kapil, and Shivam Kumar under the
            supervision of Dr. Sanjeet Kumar, we’re ready to dig in and get our hands dirty—are you?
          </p>
        </div>

        {/* Right Services Accordion (Furrow Exact) */}
        <div className="furrow-services-wrapper">
          <h3>Services</h3>
          {SERVICES_ITEMS.map(([item, services], itemIndex) => (
            <React.Fragment key={item}>
              <button
                type="button"
                className="furrow-accordion-toggle"
                aria-expanded={itemIndex === selectedItem}
                onClick={() => setSelectedItem(itemIndex === selectedItem ? -1 : itemIndex)}
                onMouseEnter={() => handleMouseEnter(itemIndex)}
                onMouseLeave={() => handleMouseLeave(itemIndex)}
              >
                {item}
              </button>
              <motion.div
                className="furrow-accordion-content"
                animate={{
                  height: itemIndex === selectedItem ? 'auto' : 0,
                  opacity: itemIndex === selectedItem ? 1 : 0,
                }}
                transition={{ duration: 0.5, ease: [0, 0.7, 0.29, 0.97] }}
              >
                {services.map((service, serviceIndex) => (
                  <p key={`${itemIndex}_${serviceIndex}`}>{service}</p>
                ))}
              </motion.div>
            </React.Fragment>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FurrowAbout;
