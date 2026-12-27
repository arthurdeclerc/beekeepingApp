// Story_040: tests run in the Belgian time zone on every computer, so the date tests are reliable.
module.exports = async () => {
  process.env.TZ = 'Europe/Brussels';
};
