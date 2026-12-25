import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeRemotePose,
  searchRemotePoses,
} from '../../src/app/ai-pose-gallery-client.js';

test('normalizeRemotePose skips NSFW entries and switches depth/mannequin URLs', () => {
  assert.equal(normalizeRemotePose({ id: 'x', is_nsfw: true }), null);

  const raw = {
    id: 'full_single_P001_front',
    pose_number: 'P001',
    name_en: 'Leaning-back sit',
    category_en: 'Sitting',
    angle_en: 'Front',
    system_en: 'Full body (solo) · Standard',
    is_nsfw: false,
    thumbnail_url: 'https://example.com/thumb.jpg',
    mannequin_url: 'https://example.com/full.png',
    depth_thumbnail_url: 'https://example.com/depth-thumb.webp',
    depth_url: 'https://example.com/depth.webp',
  };

  const mannequin = normalizeRemotePose(raw, false);
  assert.equal(mannequin.thumbnailUrl, 'https://example.com/thumb.jpg');
  assert.equal(mannequin.imageUrl, 'https://example.com/full.png');

  const depth = normalizeRemotePose(raw, true);
  assert.equal(depth.thumbnailUrl, 'https://example.com/depth-thumb.webp');
  assert.equal(depth.imageUrl, 'https://example.com/depth.webp');
});

test('searchRemotePoses enforces include_nsfw=false and parses MCP payload', async () => {
  let sentBody = null;
  const result = await searchRemotePoses(
    { query: 'sit', angle: 'front', limit: 6, useDepth: true },
    async (_url, init) => {
      sentBody = JSON.parse(init.body);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          result: {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  total_matched: 2,
                  offset: 0,
                  sfw_filtered: true,
                  items: [
                    {
                      id: 'p1',
                      name_en: 'Safe Pose',
                      category_en: 'Sitting',
                      angle_en: 'Front',
                      is_nsfw: false,
                      thumbnail_url: 'https://example.com/t1.jpg',
                      depth_thumbnail_url: 'https://example.com/d1.webp',
                    },
                    {
                      id: 'p2',
                      name_en: 'Blocked Pose',
                      is_nsfw: true,
                    },
                  ],
                }),
              },
            ],
          },
        }),
      };
    },
  );

  assert.equal(sentBody.params.arguments.include_nsfw, false);
  assert.equal(sentBody.params.arguments.angle, 'front');
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].id, 'p1');
});
